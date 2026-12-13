import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { isLocale, type Locale } from "@/lib/content/locales";
import { loadVoices } from "@/lib/speech/voices";
import { recordWebTtsChars } from "@/lib/server/sarvam-spend";
import { PROVIDER_TIMEOUT_VOICE_MS } from "@/v4/server/fetch-with-timeout";

const BULBUL_URL = "https://api.sarvam.ai/text-to-speech";
const CACHE_ROOT = path.join(process.cwd(), "audio-cache", "web-tts");

function cacheKey(locale: Locale, speaker: string, text: string): string {
  const h = crypto.createHash("sha256").update(`${locale}\0${speaker}\0${text}`).digest("hex");
  return h;
}

function readCache(key: string): Buffer | null {
  const file = path.join(CACHE_ROOT, `${key}.mp3`);
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file);
}

function writeCache(key: string, mp3: Buffer): void {
  fs.mkdirSync(CACHE_ROOT, { recursive: true });
  fs.writeFileSync(path.join(CACHE_ROOT, `${key}.mp3`), mp3);
}

/** Sarvam key from env, else the encrypted /admin vault. Never returned to clients. */
export async function resolveSarvamKey(): Promise<string | undefined> {
  const fromEnv = process.env.SARVAM_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  try {
    const { decryptProviderConfig } = await import("@/v4/server/vault");
    return decryptProviderConfig("sarvam")?.apiKey?.trim() || undefined;
  } catch {
    return undefined;
  }
}

export async function synthesizeBulbulMp3(locale: Locale, text: string): Promise<Buffer> {
  const norm = text.replace(/\s+/g, " ").trim();
  if (!norm) throw new Error("empty tts");
  const voices = loadVoices(locale);
  const bulbul = voices.bulbul;
  if (!bulbul) throw new Error(`no Bulbul voice for ${locale}`);
  const key = cacheKey(locale, bulbul.speaker, norm);
  const hit = readCache(key);
  if (hit) return hit;

  const apiKey = await resolveSarvamKey();
  if (!apiKey) throw new Error("SARVAM_API_KEY missing");

  const res = await fetch(BULBUL_URL, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_VOICE_MS),
    body: JSON.stringify({
      text: norm,
      language_code: bulbul.language_code,
      model: bulbul.model,
      speaker: bulbul.speaker,
      speech_sample_rate: 24000,
      output_audio_codec: "mp3",
      pace: 0.95,
    }),
  });
  if (!res.ok) throw new Error(`bulbul ${res.status}`);
  const json = (await res.json()) as { audios?: string[] };
  const b64 = json.audios?.[0];
  if (!b64) throw new Error("bulbul empty");
  const mp3 = Buffer.from(b64, "base64");
  if (mp3.length < 500) throw new Error("bulbul no audio");
  recordWebTtsChars(norm.length);
  writeCache(key, mp3);
  return mp3;
}

export function parseTtsLocale(raw: string | null, lang: "hi" | "en"): Locale {
  if (raw && isLocale(raw)) return raw;
  return lang === "en" ? "en-IN" : "hi";
}