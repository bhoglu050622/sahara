/**
 * Single source of truth for Sahara's 12 language choices (Auto + English + 11 Sarvam Indian languages).
 * Client-safe (no server-only imports). Bulbul speaker per language lives in content/<locale>/voices.json
 * and is resolved server-side by resolveBulbulVoice(ttsLocale).
 */
import type { TtsLocale } from "./lang";

export const SARVAM_LANG_CODES = [
  "en-IN", "hi-IN", "ta-IN", "te-IN", "kn-IN", "ml-IN", "mr-IN", "bn-IN", "gu-IN", "pa-IN", "od-IN",
] as const;
/** Sarvam BCP-47 code (Sarvam uses od-IN for Odia; or-IN is accepted as an alias by toSarvamCode). */
export type SarvamLangCode = (typeof SARVAM_LANG_CODES)[number];
export type LanguageChoice = "auto" | SarvamLangCode;

export type LanguageMeta = {
  code: SarvamLangCode;
  tts: TtsLocale;
  english: string;
  native: string;
  /** Short greeting in the language, used for the "say hello" hint in the UI. */
  hello: string;
  /** Font helper class for the script (Tailwind/global CSS). */
  script: "latin" | "devanagari" | "tamil" | "telugu" | "kannada" | "malayalam" | "bengali" | "gujarati" | "gurmukhi" | "odia";
};

export const LANGUAGES: readonly LanguageMeta[] = [
  { code: "en-IN", tts: "en-IN", english: "English", native: "English", hello: "Good morning, Papa ji", script: "latin" },
  { code: "hi-IN", tts: "hi", english: "Hindi", native: "हिन्दी", hello: "नमस्ते पापा जी", script: "devanagari" },
  { code: "ta-IN", tts: "ta", english: "Tamil", native: "தமிழ்", hello: "வணக்கம் அப்பா", script: "tamil" },
  { code: "te-IN", tts: "te", english: "Telugu", native: "తెలుగు", hello: "నమస్కారం నాన్నగారు", script: "telugu" },
  { code: "kn-IN", tts: "kn", english: "Kannada", native: "ಕನ್ನಡ", hello: "ನಮಸ್ಕಾರ ಅಪ್ಪಾಜಿ", script: "kannada" },
  { code: "ml-IN", tts: "ml", english: "Malayalam", native: "മലയാളം", hello: "നമസ്കാരം അച്ഛാ", script: "malayalam" },
  { code: "mr-IN", tts: "mr", english: "Marathi", native: "मराठी", hello: "नमस्कार बाबा", script: "devanagari" },
  { code: "bn-IN", tts: "bn", english: "Bengali", native: "বাংলা", hello: "নমস্কার বাবা", script: "bengali" },
  { code: "gu-IN", tts: "gu", english: "Gujarati", native: "ગુજરાતી", hello: "નમસ્તે બાપુજી", script: "gujarati" },
  { code: "pa-IN", tts: "pa", english: "Punjabi", native: "ਪੰਜਾਬੀ", hello: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਪਾਪਾ ਜੀ", script: "gurmukhi" },
  { code: "od-IN", tts: "or", english: "Odia", native: "ଓଡ଼ିଆ", hello: "ନମସ୍କାର ବାପା", script: "odia" },
];

export const LANGUAGE_CHOICES: readonly { choice: LanguageChoice; native: string; english: string }[] = [
  { choice: "auto", native: "Auto", english: "Any language" },
  ...LANGUAGES.map((l) => ({ choice: l.code as LanguageChoice, native: l.native, english: l.english })),
];

const BY_CODE = new Map<string, LanguageMeta>(LANGUAGES.map((l) => [l.code, l]));
const BY_TTS = new Map<string, LanguageMeta>(LANGUAGES.map((l) => [l.tts, l]));

/** Map any hint ("ta", "ta-IN", "Tamil", "or-IN", TtsLocale) to a Sarvam code; null if unknown. */
export function toSarvamCode(hint?: string | null): SarvamLangCode | null {
  if (!hint) return null;
  const h = hint.trim().replace("_", "-");
  if (BY_CODE.has(h)) return h as SarvamLangCode;
  const low = h.toLowerCase();
  if (low === "or-in" || low === "or" || low === "odia" || low === "oriya" || low === "od") return "od-IN";
  if (low === "en" || low.startsWith("en-") || low === "english") return "en-IN";
  const base = low.split("-")[0];
  const tts = BY_TTS.get(base);
  if (tts) return tts.code;
  const byName = LANGUAGES.find((l) => l.english.toLowerCase() === base);
  if (byName) return byName.code;
  if (base === "hinglish" || base === "ur" || base === "urdu") return "hi-IN";
  if (base === "as" || base === "assamese" || base === "bangla") return "bn-IN";
  return null;
}

export function languageMeta(code?: string | null): LanguageMeta | null {
  const c = toSarvamCode(code);
  return c ? (BY_CODE.get(c) ?? null) : null;
}

/** TtsLocale (used by detectLocale / Bulbul voices) → Sarvam code. */
export function ttsToSarvam(locale: TtsLocale): SarvamLangCode {
  return toSarvamCode(locale) ?? "hi-IN";
}

/**
 * Contract for the live coach hook (src/v4/live/use-live-coach.ts) — the UI consumes exactly this.
 * - detectedLanguage: language of Papa ji's latest turn (null until he speaks).
 * - languageChoice / setLanguageChoice: "auto" = follow the caller; a code = steer the coach mid-call.
 * - languageSwitches: count of mid-conversation switches detected (for the "switched" pill animation).
 */
export type LiveLanguageControls = {
  detectedLanguage: SarvamLangCode | null;
  previousLanguage: SarvamLangCode | null;
  languageSwitches: number;
  languageChoice: LanguageChoice;
  setLanguageChoice: (choice: LanguageChoice) => void;
};
