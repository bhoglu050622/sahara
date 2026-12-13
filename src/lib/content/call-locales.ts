import { canSelectCallLocale, loadLocaleStatus } from "@/lib/content";
import { LOCALES, languageToLocale, type Locale } from "@/lib/content/locales";
import type { Language } from "@/lib/types";

const LABELS: Record<Locale, { native: string; en: string }> = {
  hi: { native: "हिन्दी", en: "Hindi" },
  "hi-Latn": { native: "Hinglish", en: "Hinglish" },
  "en-IN": { native: "English", en: "English (India)" },
  pa: { native: "ਪੰਜਾਬੀ", en: "Punjabi" },
  bn: { native: "বাংলা", en: "Bengali" },
  mr: { native: "मराठी", en: "Marathi" },
  te: { native: "తెలుగు", en: "Telugu" },
  ta: { native: "தமிழ்", en: "Tamil" },
  gu: { native: "ગુજરાતી", en: "Gujarati" },
  kn: { native: "ಕನ್ನಡ", en: "Kannada" },
  ml: { native: "മലയാളം", en: "Malayalam" },
  or: { native: "ଓଡ଼ିଆ", en: "Odia" },
  as: { native: "অসমীয়া", en: "Assamese" },
  ur: { native: "اردو", en: "Urdu" },
};

export function callLocaleOptions(opts: { simulator: boolean }) {
  return LOCALES.map((id) => {
    const status = loadLocaleStatus(id).status;
    const selectable = canSelectCallLocale(id, opts);
    return {
      id,
      ...LABELS[id],
      status,
      selectable,
      beta: status === "draft",
    };
  });
}

/** BCP47 tag for STT/TTS (browser neural clip + speech recognition). */
export function speechBcp47ForCallLocale(locale: Locale): string {
  const map: Record<Locale, string> = {
    hi: "hi-IN",
    "hi-Latn": "hi-IN",
    "en-IN": "en-IN",
    pa: "pa-IN",
    bn: "bn-IN",
    mr: "mr-IN",
    te: "te-IN",
    ta: "ta-IN",
    gu: "gu-IN",
    kn: "kn-IN",
    ml: "ml-IN",
    or: "or-IN",
    as: "as-IN",
    ur: "ur-IN",
  };
  return map[locale] ?? "hi-IN";
}

export function engineLocaleForElder(language: Language, callLocale?: string): Locale {
  if (callLocale && (LOCALES as readonly string[]).includes(callLocale)) {
    return callLocale as Locale;
  }
  return languageToLocale(language);
}