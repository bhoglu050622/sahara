import { z } from "zod";
import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { getProviderConfig, reserveSpend } from "@/v4/runtime/providers";
import { detectLocale, normalizeLocale } from "@/v4/live/lang";
import { resolveBulbulVoice } from "@/v4/live/bulbul-voice";
import { ttsToSarvam } from "@/v4/live/languages";

export const dynamic = "force-dynamic";

const Body = z.object({ text: z.string().min(1).max(500), lang: z.string().max(20).optional() });

/**
 * Sarvam Bulbul dynamic TTS for the browser fallback path, all 11 languages (content/<locale>/voices.json).
 * The text's script decides (Tamil script → Tamil voice); Latin text uses the requested `lang` (any Sarvam code, od-IN ok).
 */
export async function POST(req: Request) {
  if (!sameOriginOk(req)) return apiError("origin", "Same-origin required", 403);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return apiError("invalid", "Invalid TTS request", 400);
  const text = parsed.data.text.replace(/\s+/g, " ").trim();
  const locale = detectLocale(text, normalizeLocale(parsed.data.lang));
  const voice = resolveBulbulVoice(locale);
  if (!voice) return apiError("unsupported", "No voice for " + locale, 422);

  const cfg = await getProviderConfig("sarvam");
  if (!cfg?.apiKey) return apiError("not_configured", "Sarvam not configured", 503);
  if (!(await reserveSpend("sarvam", Math.max(1, Math.ceil(text.length / 100))))) return apiError("spend_cap", "TTS paused", 429);

  try {
    const res = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "api-subscription-key": cfg.apiKey, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(4_000),
      body: JSON.stringify({
        text,
        language_code: voice.language_code,
        model: voice.model,
        speaker: voice.speaker,
        speech_sample_rate: 24000,
        output_audio_codec: "mp3",
        pace: 0.92,
      }),
    });
    if (!res.ok) return apiError("provider", "Bulbul " + res.status, 502);
    const json = (await res.json()) as { audios?: string[] };
    const b64 = json.audios?.[0];
    if (!b64) return apiError("provider", "Bulbul empty", 502);
    return new Response(Buffer.from(b64, "base64"), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "X-Sahara-Locale": locale, "X-Sahara-Language": ttsToSarvam(locale), "X-Sahara-Voice": voice.speaker },
    });
  } catch {
    return apiError("provider", "Bulbul timeout", 504);
  }
}
