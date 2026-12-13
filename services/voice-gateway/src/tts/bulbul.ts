import type { Locale } from "@/lib/content/locales";
import { clipContentHash, loadVoices } from "@/lib/speech/voices";
import { getSpendMeter } from "../spend-guard.js";
import {
  readCachedFormat,
  synthesizeAzureClip,
  writeCachedFormat,
  writeDynamicCache,
  type TtsFormat,
} from "./azure.js";

const BULBUL_URL = "https://api.sarvam.ai/text-to-speech";

export type BulbulResult = { mp3: Buffer; ulaw: Buffer };

const AZURE_DYNAMIC_LOCALES = new Set<Locale>(["as", "ur"]);

export type SynthesizeDynamicOpts = {
  sarvamApiKey?: string;
  azureSynth?: (locale: Locale, text: string, format: TtsFormat) => Promise<BulbulResult>;
  format?: TtsFormat;
};

function mergeParts(
  cached: Partial<BulbulResult>,
  fresh: BulbulResult,
  needMp3: boolean,
  needUlaw: boolean,
): BulbulResult {
  return {
    mp3: needMp3 ? (cached.mp3?.length ? cached.mp3 : fresh.mp3) : Buffer.alloc(0),
    ulaw: needUlaw ? (cached.ulaw?.length ? cached.ulaw : fresh.ulaw) : Buffer.alloc(0),
  };
}

async function defaultAzureSynth(locale: Locale, text: string, format: TtsFormat): Promise<BulbulResult> {
  return synthesizeAzureClip(locale, text, { format });
}

/** In-memory TTS cache (locale + speaker + format + text): repeated prompts play in ~0ms instead of 1.5–2.2s. */
const MEM_CACHE_MAX = 400;
const memCache = new Map<string, Promise<BulbulResult>>();

export function clearDynamicTtsMemCache(): void {
  memCache.clear();
}

export function dynamicTtsMemCacheSize(): number {
  return memCache.size;
}

export function synthesizeDynamicLine(
  locale: Locale,
  text: string,
  opts: SynthesizeDynamicOpts = {},
): Promise<BulbulResult> {
  const norm = text.replace(/\s+/g, " ").trim();
  if (!norm) return Promise.reject(new Error("empty dynamic line"));
  if (opts.azureSynth) return synthesizeDynamicLineUncached(locale, norm, opts);
  let speaker = "";
  try {
    const v = loadVoices(locale);
    speaker = v.bulbul?.speaker ?? v.azure.voice;
  } catch {
    speaker = "";
  }
  const key = locale + "\0" + speaker + "\0" + (opts.format ?? "both") + "\0" + norm;
  const hit = memCache.get(key);
  if (hit) {
    memCache.delete(key);
    memCache.set(key, hit);
    return hit;
  }
  const pending = synthesizeDynamicLineUncached(locale, norm, opts);
  memCache.set(key, pending);
  pending.catch(() => {
    if (memCache.get(key) === pending) memCache.delete(key);
  });
  while (memCache.size > MEM_CACHE_MAX) {
    const oldest = memCache.keys().next().value;
    if (oldest === undefined) break;
    memCache.delete(oldest);
  }
  return pending;
}

/** Warm the cache for lines we are about to say (fire-and-forget). */
export function prewarmDynamicLines(locale: Locale, texts: string[], opts: SynthesizeDynamicOpts = {}): void {
  if (!process.env.SARVAM_API_KEY && !opts.sarvamApiKey) return;
  for (const t of texts) {
    if (t && t.trim()) synthesizeDynamicLine(locale, t, opts).catch(() => undefined);
  }
}

async function synthesizeDynamicLineUncached(
  locale: Locale,
  text: string,
  opts: SynthesizeDynamicOpts = {},
): Promise<BulbulResult> {
  const norm = text.replace(/\s+/g, " ").trim();
  if (!norm) throw new Error("empty dynamic line");
  const format = opts.format ?? "both";
  const needMp3 = format === "mp3" || format === "both";
  const needUlaw = format === "ulaw" || format === "both";

  const voices = loadVoices(locale);
  const hash = clipContentHash({
    locale,
    provider: AZURE_DYNAMIC_LOCALES.has(locale) ? "azure" : "bulbul",
    voice: voices.bulbul?.speaker ?? voices.azure.voice,
    rate: voices.azure.rate,
    text: norm,
  });

  const cachedMp3 = needMp3 ? readCachedFormat(locale, hash, "mp3") : null;
  const cachedUlaw = needUlaw ? readCachedFormat(locale, hash, "ulaw") : null;
  if ((!needMp3 || cachedMp3) && (!needUlaw || cachedUlaw)) {
    return {
      mp3: cachedMp3 ?? Buffer.alloc(0),
      ulaw: cachedUlaw ?? Buffer.alloc(0),
    };
  }

  const cachedPartial: Partial<BulbulResult> = {
    mp3: cachedMp3 ?? undefined,
    ulaw: cachedUlaw ?? undefined,
  };
  const fetchFormat: TtsFormat =
    cachedMp3 && needUlaw && !cachedUlaw ? "ulaw" : cachedUlaw && needMp3 && !cachedMp3 ? "mp3" : format;

  const azureSynth = opts.azureSynth ?? (process.env.AZURE_SPEECH_KEY?.trim() ? defaultAzureSynth : undefined);

  let out: BulbulResult;
  if (AZURE_DYNAMIC_LOCALES.has(locale)) {
    if (!azureSynth) throw new Error("as/ur dynamic TTS needs Azure");
    out = await azureSynth(locale, norm, fetchFormat);
  } else {
    try {
      out = await bulbulRest(norm, locale, opts.sarvamApiKey, fetchFormat);
      getSpendMeter().recordTtsChars(norm.length);
    } catch (bulbulErr) {
      if (azureSynth) {
        out = await azureSynth(locale, norm, fetchFormat);
      } else {
        throw bulbulErr;
      }
    }
  }

  const merged = mergeParts(cachedPartial, out, needMp3, needUlaw);
  if (merged.mp3.length) writeCachedFormat(locale, hash, "mp3", merged.mp3);
  if (merged.ulaw.length) writeCachedFormat(locale, hash, "ulaw", merged.ulaw);
  if (format === "both" && merged.mp3.length && merged.ulaw.length) {
    writeDynamicCache(locale, hash, merged);
  }
  return merged;
}

/** Pre-render or dynamic line via Sarvam Bulbul REST (mp3 + μ-law). */
export async function synthesizeBulbulClip(
  locale: Locale,
  text: string,
  apiKey?: string,
  format: TtsFormat = "both",
): Promise<BulbulResult> {
  return bulbulRest(text, locale, apiKey, format);
}

async function bulbulRest(
  text: string,
  locale: Locale,
  apiKey: string | undefined,
  format: TtsFormat,
): Promise<BulbulResult> {
  const key = apiKey ?? process.env.SARVAM_API_KEY ?? "";
  if (!key) throw new Error("SARVAM_API_KEY missing for dynamic TTS");
  const voices = loadVoices(locale);
  const bulbul = voices.bulbul;
  if (!bulbul) throw new Error(`no Bulbul voice for ${locale}`);

  const needMp3 = format === "mp3" || format === "both";
  const needUlaw = format === "ulaw" || format === "both";
  let mp3 = Buffer.alloc(0);
  let ulaw = Buffer.alloc(0);

  if (needMp3) {
    const res = await fetch(BULBUL_URL, {
      method: "POST",
      headers: {
        "api-subscription-key": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        language_code: bulbul.language_code,
        model: bulbul.model,
        speaker: bulbul.speaker,
        speech_sample_rate: 8000,
        output_audio_codec: "mp3",
        pace: 0.95,
      }),
    });
    if (!res.ok) throw new Error(`bulbul ${res.status}`);
    const json = (await res.json()) as { audios?: string[] };
    const b64 = json.audios?.[0];
    if (!b64) throw new Error("bulbul empty");
    mp3 = Buffer.from(b64, "base64");
  }

  if (needUlaw) {
    const mulawRes = await fetch(BULBUL_URL, {
      method: "POST",
      headers: {
        "api-subscription-key": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        language_code: bulbul.language_code,
        model: bulbul.model,
        speaker: bulbul.speaker,
        speech_sample_rate: 8000,
        output_audio_codec: "mulaw",
        pace: 0.95,
      }),
    });
    if (!mulawRes.ok) throw new Error(`bulbul mulaw ${mulawRes.status}`);
    const mulawJson = (await mulawRes.json()) as { audios?: string[] };
    const mulawB64 = mulawJson.audios?.[0];
    if (!mulawB64) throw new Error("bulbul mulaw empty");
    ulaw = Buffer.from(mulawB64, "base64");
  }

  return { mp3, ulaw };
}