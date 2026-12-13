/**
 * Shared by the browser, the /api/tts route and scripts/gen-audio.ts, so all three agree on
 * which text a line is read from and where its pre-made MP3 lives.
 */

export type TtsLang = "hi" | "en";

/** Microsoft neural voices (free Edge read-aloud service, no key). Both are female. */
export const TTS_VOICES: Record<TtsLang, string> = {
  hi: "hi-IN-SwaraNeural",
  en: "en-IN-NeerjaNeural",
};

/** A touch slower than default: easier for elders to follow. */
export const TTS_RATE = "-5%";

export const TTS_MAX_CHARS = 400;

const DEVANAGARI = /[\u0900-\u097F]/;

export interface TtsLine {
  text: string;
  alt?: string;
  speak?: string;
}

export function normalizeTtsText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Prefer `speak` for non-Hindi speech locales; Hindi voices need Devanagari in alt/speak. */
export function ttsTextFor(line: TtsLine, lang: TtsLang, speechLocale = "hi-IN"): string {
  if (lang === "en" || speechLocale.startsWith("en")) return normalizeTtsText(line.text);
  const speak = line.speak?.trim();
  const alt = line.alt?.trim();
  if (speechLocale.startsWith("hi")) {
    if (alt && DEVANAGARI.test(alt)) return normalizeTtsText(alt);
    if (speak && DEVANAGARI.test(speak)) return normalizeTtsText(speak);
    return normalizeTtsText(speak || line.text);
  }
  if (speak) return normalizeTtsText(speak);
  return normalizeTtsText(line.text);
}

/** cyrb53: small, fast, stable string hash; good enough to name cache files. */
function cyrb53(str: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** File name (without .mp3) of a pre-made clip under public/audio. */
export function ttsKey(lang: TtsLang, text: string): string {
  return `${lang}-${cyrb53(`${TTS_VOICES[lang]}|${TTS_RATE}|${normalizeTtsText(text)}`)}`;
}
