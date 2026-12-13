import fs from "node:fs";
import path from "node:path";
import type { Locale } from "@/lib/content/locales";
import { loadVoices } from "@/lib/speech/voices";

export type AzureTtsResult = { mp3: Buffer; ulaw: Buffer };

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type TtsFormat = "ulaw" | "mp3" | "both";

export async function synthesizeAzureClip(
  locale: Locale,
  text: string,
  opts: { apiKey?: string; region?: string; format?: TtsFormat } = {},
): Promise<AzureTtsResult> {
  const key = opts.apiKey ?? process.env.AZURE_SPEECH_KEY ?? "";
  const region = opts.region ?? process.env.AZURE_SPEECH_REGION ?? "centralindia";
  if (!key) throw new Error("AZURE_SPEECH_KEY missing");
  const format = opts.format ?? "both";
  const voices = loadVoices(locale);
  const ssml = `<speak version="1.0" xml:lang="${voices.azure.voice.split("-").slice(0, 2).join("-")}">
  <voice name="${voices.azure.voice}">
    <prosody rate="${voices.azure.rate}">${escapeXml(text)}</prosody>
  </voice>
</speak>`;

  const mp3 =
    format === "ulaw"
      ? Buffer.alloc(0)
      : await azurePost(ssml, key, region, "audio-16khz-32kbitrate-mono-mp3");
  const ulaw =
    format === "mp3"
      ? Buffer.alloc(0)
      : stripWavHeader(await azurePost(ssml, key, region, "riff-8khz-8bit-mono-mulaw"));
  return { mp3, ulaw };
}

async function azurePost(ssml: string, key: string, region: string, format: string): Promise<Buffer> {
  const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": format,
    },
    body: ssml,
  });
  if (!res.ok) throw new Error(`azure tts ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

function stripWavHeader(riff: Buffer): Buffer {
  if (riff.length < 44 || riff.toString("ascii", 0, 4) !== "RIFF") return riff;
  return riff.subarray(44);
}

export type DynamicCacheEntry = { hash: string; mp3: string; ulaw: string };

const CACHE_ROOT = path.join(process.cwd(), "audio-cache", "dynamic");

export function dynamicCachePath(locale: Locale, hash: string, ext: "mp3" | "ulaw"): string {
  return path.join(CACHE_ROOT, locale, `${hash}.${ext}`);
}

export function readCachedFormat(locale: Locale, hash: string, ext: "mp3" | "ulaw"): Buffer | null {
  const p = dynamicCachePath(locale, hash, ext);
  if (!fs.existsSync(p)) return null;
  return fs.readFileSync(p);
}

export function readDynamicCache(locale: Locale, hash: string): DynamicCacheEntry | null {
  const mp3 = dynamicCachePath(locale, hash, "mp3");
  const ulaw = dynamicCachePath(locale, hash, "ulaw");
  if (!fs.existsSync(mp3) || !fs.existsSync(ulaw)) return null;
  return { hash, mp3, ulaw };
}

export function writeCachedFormat(locale: Locale, hash: string, ext: "mp3" | "ulaw", data: Buffer): void {
  const dir = path.join(CACHE_ROOT, locale);
  fs.mkdirSync(dir, { recursive: true });
  if (data.length > 0) fs.writeFileSync(dynamicCachePath(locale, hash, ext), data);
}

export function writeDynamicCache(locale: Locale, hash: string, files: AzureTtsResult): void {
  writeCachedFormat(locale, hash, "mp3", files.mp3);
  writeCachedFormat(locale, hash, "ulaw", files.ulaw);
}