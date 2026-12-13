import fs from "node:fs";
import path from "node:path";
import type { Locale } from "@/lib/content/locales";

export type VoicesFile = {
  locale: Locale;
  azure: { voice: string; rate: string };
  bulbul: { model: string; language_code: string; speaker: string } | null;
  sarvam: { language_code: string; mode: string; stream_type: string };
};

export function voicesPath(locale: Locale): string {
  return path.join(process.cwd(), "content", locale, "voices.json");
}

export function loadVoices(locale: Locale): VoicesFile {
  const raw = fs.readFileSync(voicesPath(locale), "utf8");
  return JSON.parse(raw) as VoicesFile;
}

/** Stable cache key for clip + dynamic TTS (PLAN A12). */
export function clipContentHash(parts: {
  locale: Locale;
  provider: string;
  voice: string;
  rate: string;
  text: string;
}): string {
  const norm = parts.text.replace(/\s+/g, " ").trim();
  const key = `${parts.locale}|${parts.provider}|${parts.voice}|${parts.rate}|${norm}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < key.length; i++) {
    const ch = key.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return ((h2 >>> 0).toString(36) + (h1 >>> 0).toString(36)).slice(0, 12);
}