import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Carrier, VoiceNote } from "@/v3/contracts";
import { readStore, updateStore } from "@/lib/server/store";

const execFileAsync = promisify(execFile);

const ALLOWED_MIME = new Set(["audio/webm", "audio/ogg", "audio/mpeg", "audio/mp3", "audio/wav"]);
const MAX_BYTES = 1_000_000;
const MAX_DURATION_SEC = 20;

export function voiceNotesDir(): string {
  const base = process.env.DATA_DIR?.trim() || path.join(process.cwd(), "data");
  return path.join(base, "voice-notes");
}

export async function ffmpegPath(): Promise<string | null> {
  const configured = process.env.SAHARA_FFMPEG?.trim();
  if (configured && fs.existsSync(configured)) return configured;
  try {
    const { stdout } = await execFileAsync("which", ["ffmpeg"]);
    const p = stdout.trim();
    return p || null;
  } catch {
    return null;
  }
}

export async function convertToMp3(inputPath: string, outputPath: string): Promise<boolean> {
  const ff = await ffmpegPath();
  if (!ff) return false;
  try {
    await execFileAsync(ff, ["-y", "-i", inputPath, "-ar", "22050", "-ac", "1", "-codec:a", "libmp3lame", outputPath]);
    return fs.existsSync(outputPath);
  } catch {
    return false;
  }
}

export function listVoiceNotes(elderId: string): VoiceNote[] {
  return (readStore().voiceNotes ?? []).filter((n) => n.elderId === elderId);
}

export function getVoiceNote(id: string): VoiceNote | undefined {
  return (readStore().voiceNotes ?? []).find((n) => n.id === id);
}

export type SaveVoiceNoteInput = {
  elderId: string;
  from: string;
  buffer: Buffer;
  mime: string;
  durationSec: number;
};

export async function saveVoiceNote(input: SaveVoiceNoteInput): Promise<VoiceNote> {
  if (!ALLOWED_MIME.has(input.mime)) {
    throw new Error("unsupported_mime");
  }
  if (input.buffer.length > MAX_BYTES) {
    throw new Error("too_large");
  }
  if (input.durationSec > MAX_DURATION_SEC) {
    throw new Error("too_long");
  }

  const id = randomUUID();
  const dir = voiceNotesDir();
  fs.mkdirSync(dir, { recursive: true });
  const rawExt = input.mime.includes("ogg") ? "ogg" : input.mime.includes("mpeg") ? "mp3" : "webm";
  const rawPath = path.join(dir, `${id}.${rawExt}`);
  fs.writeFileSync(rawPath, input.buffer);

  const mp3Path = path.join(dir, `${id}.mp3`);
  const converted = await convertToMp3(rawPath, mp3Path);
  const playable: Carrier[] = converted ? ["browser", "fake", "exotel_ivr"] : ["browser", "fake"];

  const note: VoiceNote = {
    id,
    elderId: input.elderId,
    from: input.from,
    durationSec: input.durationSec,
    path: converted ? mp3Path : rawPath,
    mime: converted ? "audio/mpeg" : input.mime,
    playable,
    createdAt: new Date().toISOString(),
  };

  updateStore((data) => {
    if (!data.voiceNotes) data.voiceNotes = [];
    data.voiceNotes.push(note);
  });

  return note;
}

export function audioFileForNote(note: VoiceNote): string {
  const p = note.path;
  if (path.isAbsolute(p)) return p;
  return path.join(process.cwd(), p.replace(/^\//, ""));
}