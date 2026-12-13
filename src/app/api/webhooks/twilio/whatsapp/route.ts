import crypto from "node:crypto";
import { readStore } from "@/lib/server/store";
import { toE164 } from "@/lib/phone";
import { handleFamilyReply } from "@/lib/server/whatsapp/family-actions";
import { transcribeVoiceNote } from "@/lib/server/whatsapp/voice-note-stt";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const env = (n: string) => (process.env[n] ?? "").trim();

function twiml(message: string | null): Response {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const body = message ? `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${esc(message)}</Message></Response>` : `<?xml version="1.0" encoding="UTF-8"?><Response></Response>`;
  return new Response(body, { status: 200, headers: { "Content-Type": "text/xml" } });
}

/** Twilio X-Twilio-Signature (HMAC-SHA1 over URL + sorted params). */
function validSignature(url: string, params: Record<string, string>, sig: string | null, token: string): boolean {
  if (!sig) return false;
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  const expected = crypto.createHmac("sha1", token).update(data).digest("base64");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
  } catch {
    return false;
  }
}

/** Inbound family WhatsApp via Twilio: text or voice note → recall / reschedule / "what happened?" actions. */
export async function POST(request: Request) {
  const raw = await request.text();
  const params: Record<string, string> = {};
  for (const [k, v] of new URLSearchParams(raw)) params[k] = v;
  const token = env("TWILIO_AUTH_TOKEN");
  if (token && env("SAHARA_TWILIO_SKIP_SIGNATURE") !== "1") {
    const proto = request.headers.get("x-forwarded-proto") ?? "https";
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
    const url = proto + "://" + host + new URL(request.url).pathname;
    if (!validSignature(url, params, request.headers.get("x-twilio-signature"), token)) {
      return new Response("invalid signature", { status: 403 });
    }
  }

  const from = toE164((params.From ?? "").replace(/^whatsapp:/, ""));
  const elder = readStore().elders.find((e) => toE164(e.familyWhatsapp ?? "") === from);
  if (!elder) return twiml(null);

  let text = (params.Body ?? "").trim();
  const numMedia = Number(params.NumMedia ?? 0);
  const mediaType = params.MediaContentType0 ?? "";
  if (numMedia > 0 && params.MediaUrl0 && mediaType.startsWith("audio")) {
    try {
      const headers: Record<string, string> = {};
      const sid = env("TWILIO_ACCOUNT_SID");
      if (sid && token && /twilio\.com/.test(params.MediaUrl0)) {
        headers.Authorization = "Basic " + Buffer.from(sid + ":" + token).toString("base64");
      }
      const res = await fetch(params.MediaUrl0, { headers, redirect: "follow", signal: AbortSignal.timeout(10_000) });
      if (res.ok) {
        const bytes = Buffer.from(await res.arrayBuffer());
        const heard = bytes.length < 8_000_000 ? await transcribeVoiceNote(bytes, mediaType) : null;
        if (heard) text = (text + " " + heard).trim();
      }
    } catch (err) {
      console.error("[sahara] voice note fetch failed:", err instanceof Error ? err.message : String(err));
    }
    if (!text) return twiml("Sorry, I couldn't hear that voice note. Reply 'call again' or 'reschedule 6pm'.");
  }

  const { reply } = await handleFamilyReply(elder, text);
  return twiml(reply);
}
