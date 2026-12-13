import { synthesize } from "@/lib/server/tts";
import { parseTtsLocale } from "@/lib/server/bulbul-tts";
import { normalizeTtsText, TTS_MAX_CHARS, ttsKey, type TtsLang } from "@/lib/tts";
import { withStore } from "@/lib/server/store";
import { rateLimitRequest, requestIp } from "@/lib/server/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cache = new Map<string, Buffer>();
const MAX_ENTRIES = 300;

async function handleGET(req: Request) {
  const limited = await rateLimitRequest(req, "tts-ip-min", requestIp(req));
  if (limited) return limited;

  const url = new URL(req.url);
  const lang: TtsLang = url.searchParams.get("lang") === "en" ? "en" : "hi";
  const locale = parseTtsLocale(url.searchParams.get("locale"), lang);
  const text = normalizeTtsText(url.searchParams.get("text") ?? "");
  if (!text) return Response.json({ error: "text required" }, { status: 400 });
  if (text.length > TTS_MAX_CHARS) return Response.json({ error: "text too long" }, { status: 413 });

  const key = ttsKey(lang, text);
  let audio = cache.get(key);
  if (!audio) {
    try {
      audio = await synthesize(text, lang, locale);
    } catch {
      return Response.json({ error: "tts unavailable" }, { status: 503 });
    }
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(key, audio);
  }
  return new Response(new Uint8Array(audio), {
    headers: {
      "content-type": "audio/mpeg",
      "content-length": String(audio.length),
      "cache-control": "public, max-age=86400, s-maxage=31536000, immutable",
    },
  });
}

export const GET = withStore(handleGET);