/** Script-based language detection for TTS routing (Sarvam Bulbul locales). */
export type TtsLocale = "en-IN" | "hi" | "pa" | "ta" | "te" | "kn" | "mr" | "bn" | "gu" | "ml" | "or" | "ur" | "as";

export const TTS_LOCALES: readonly TtsLocale[] = ["en-IN", "hi", "pa", "ta", "te", "kn", "mr", "bn", "gu", "ml", "or", "ur", "as"];

const SCRIPTS: [RegExp, TtsLocale][] = [
  [/[\u0A00-\u0A7F]/, "pa"],
  [/[\u0B80-\u0BFF]/, "ta"],
  [/[\u0C00-\u0C7F]/, "te"],
  [/[\u0C80-\u0CFF]/, "kn"],
  [/[\u0D00-\u0D7F]/, "ml"],
  [/[\u0B00-\u0B7F]/, "or"],
  [/[\u0A80-\u0AFF]/, "gu"],
  [/[\u0600-\u06FF]/, "ur"],
];

const MARATHI_HINT = /(आहे|आहात|नाही|करूया|तुम्ही|आपण|झाले|थांबा)/;
const ASSAMESE_HINT = /[ৰৱ]/;
const HINGLISH_HINT = /\b(aap|aaj|haan|nahi|nahin|bahut|thoda|dheere|karenge|kijiye|chaliye|shabaash|theek|hai|hain|kaise|jaiye|lijiye|abhi)\b/i;

/** Normalise a hint like "ta-IN", "hi_IN", "Tamil" to a TtsLocale. */
export function normalizeLocale(hint?: string | null): TtsLocale | null {
  if (!hint) return null;
  const h = hint.trim().toLowerCase().replace("_", "-");
  if (h === "en" || h.startsWith("en-")) return "en-IN";
  if (h === "od" || h.startsWith("od-")) return "or";
  const base = h.split("-")[0];
  const byName: Record<string, TtsLocale> = {
    english: "en-IN", hindi: "hi", hinglish: "hi", punjabi: "pa", tamil: "ta", telugu: "te", kannada: "kn",
    marathi: "mr", bengali: "bn", bangla: "bn", gujarati: "gu", malayalam: "ml", odia: "or", oriya: "or", urdu: "ur", assamese: "as",
  };
  if (byName[base]) return byName[base];
  return (TTS_LOCALES as readonly string[]).includes(base) ? (base as TtsLocale) : null;
}

/** Detect the reply locale from the text itself; the hint breaks ties (e.g. Marathi vs Hindi). */
export function detectLocale(text: string, hint?: string | null): TtsLocale {
  const hinted = normalizeLocale(hint);
  for (const [re, loc] of SCRIPTS) if (re.test(text)) return loc;
  if (/[\u0980-\u09FF]/.test(text)) return hinted === "as" || ASSAMESE_HINT.test(text) ? "as" : "bn";
  if (/[\u0900-\u097F]/.test(text)) return hinted === "mr" || MARATHI_HINT.test(text) ? "mr" : "hi";
  if (hinted) return hinted;
  return HINGLISH_HINT.test(text) ? "hi" : "en-IN";
}

/** Spoken stop words across languages → same deterministic Stop path as key 9. */
export const MULTILINGUAL_STOP =
  /\b(ruko|ruk\s*jao|ruk\s*jaiye|bas\s*karo|stop|enough)\b|रुको|रुकिए|रुकें|रुक जाओ|बस करो|थांबा|थांब|ਰੁਕੋ|ਬੱਸ|நிறுத்து|நிறுத்துங்கள்|ఆపు|ఆపండి|ನಿಲ್ಲಿಸಿ|ನಿಲ್ಲು|থামো|থামুন|થોભો|બસ કરો|നിർത്ത്|ରୁହ|رکو/i;
