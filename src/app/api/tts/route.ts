import { synthesize } from "@/lib/server/tts";
import { normalizeTtsText, TTS_MAX_CHARS, ttsKey, type TtsLang } from "@/lib/tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Small per-instance cache; the CDN caches the GET responses too (same URL, same audio).
const cache = new Map<string, Buffer>();
const MAX_ENTRIES = 300;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const lang: TtsLang = url.searchParams.get("lang") === "en" ? "en" : "hi";
  const text = normalizeTtsText(url.searchParams.get("text") ?? "");
  if (!text) return Response.json({ error: "text required" }, { status: 400 });
  if (text.length > TTS_MAX_CHARS) return Response.json({ error: "text too long" }, { status: 413 });

  const key = ttsKey(lang, text);
  let audio = cache.get(key);
  if (!audio) {
    try {
      audio = await synthesize(text, lang);
    } catch (err) {
      // Offline (e.g. a Docker box without internet): the browser falls back to its own voice.
      return Response.json({ error: "tts unavailable", detail: (err as Error).message }, { status: 503 });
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
