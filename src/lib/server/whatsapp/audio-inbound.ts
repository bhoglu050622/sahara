import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { VoiceNote } from "@/v3/contracts";
import { metaGraphVersion, metaWhatsAppConfigured } from "@/lib/server/whatsapp/client";
import { updateStore } from "@/lib/server/store";
import { voiceNotesDir, convertToMp3 } from "@/v3/messaging/voice-notes";
import { emit } from "@/v3/core/events";
import { PROVIDER_TIMEOUT_VOICE_MS } from "@/v4/server/fetch-with-timeout";

const env = (name: string) => (process.env[name] ?? "").trim();

async function downloadMetaMedia(mediaId: string, fetchImpl: typeof fetch): Promise<Buffer | null> {
  const token = env("META_WHATSAPP_TOKEN");
  if (!token) return null;
  try {
    const metaRes = await fetchImpl(
      `https://graph.facebook.com/${metaGraphVersion()}/${mediaId}`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(PROVIDER_TIMEOUT_VOICE_MS) },
    );
    if (!metaRes.ok) return null;
    const meta = (await metaRes.json()) as { url?: string; mime_type?: string };
    if (!meta.url) return null;
    const fileRes = await fetchImpl(meta.url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_VOICE_MS),
    });
    if (!fileRes.ok) return null;
    return Buffer.from(await fileRes.arrayBuffer());
  } catch {
    return null;
  }
}

export async function ingestWhatsAppAudioMessage(opts: {
  elderId: string;
  fromName: string;
  mediaId: string;
  fetchImpl?: typeof fetch;
}): Promise<VoiceNote | null> {
  if (!metaWhatsAppConfigured()) return null;
  const fetchImpl = opts.fetchImpl ?? fetch;
  const bytes = await downloadMetaMedia(opts.mediaId, fetchImpl);
  if (!bytes || bytes.length > 1_000_000) return null;

  const id = randomUUID();
  const dir = voiceNotesDir();
  fs.mkdirSync(dir, { recursive: true });
  const oggPath = path.join(dir, `${id}.ogg`);
  fs.writeFileSync(oggPath, bytes);
  const mp3Path = path.join(dir, `${id}.mp3`);
  const converted = await convertToMp3(oggPath, mp3Path);

  const note: VoiceNote = {
    id,
    elderId: opts.elderId,
    from: opts.fromName,
    durationSec: 0,
    path: converted ? mp3Path : oggPath,
    mime: converted ? "audio/mpeg" : "audio/ogg",
    playable: converted ? ["browser", "fake", "exotel_ivr"] : ["browser", "fake"],
    createdAt: new Date().toISOString(),
  };

  updateStore((data) => {
    if (!data.voiceNotes) data.voiceNotes = [];
    data.voiceNotes.push(note);
  });

  try {
    emit(`wa-audio-${id}`, "fake", { kind: "voicenote.received", data: { voiceNoteId: id, elderId: opts.elderId } });
  } catch {
    // ignore
  }

  return note;
}