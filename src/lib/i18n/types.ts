import { LOCALES, type Locale } from "@/lib/content/locales";
export type UiLocale = Locale;

export const UI_LOCALES = LOCALES;

export const UI_LOCALE_COOKIE = "sahara_ui_locale";

/** BCP 47 tag for `<html lang>` */
export function uiLocaleHtmlLang(locale: UiLocale): string {
  const map: Record<UiLocale, string> = {
    hi: "hi-IN",
    "hi-Latn": "hi-Latn-IN",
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
  return map[locale];
}

export function uiLocaleDir(locale: UiLocale): "ltr" | "rtl" {
  return locale === "ur" ? "rtl" : "ltr";
}

export function isEnglishUi(locale: UiLocale): boolean {
  return locale === "en-IN";
}

/** Roman-script marketing UI (en-IN + Hinglish); not the same as voice engine locale. */
export function isLatinMarketingUi(locale: UiLocale): boolean {
  return locale === "en-IN" || locale === "hi-Latn";
}

export type UiLocaleOption = {
  id: UiLocale;
  /** Native name shown in the picker */
  native: string;
  /** Short English gloss (accessibility / subtitle) */
  english: string;
};

export const UI_LOCALE_OPTIONS: UiLocaleOption[] = [
  { id: "hi", native: "हिन्दी", english: "Hindi" },
  { id: "hi-Latn", native: "Hinglish", english: "Roman Hindi" },
  { id: "en-IN", native: "English", english: "India English" },
  { id: "pa", native: "ਪੰਜਾਬੀ", english: "Punjabi" },
  { id: "mr", native: "मराठी", english: "Marathi" },
  { id: "bn", native: "বাংলা", english: "Bengali" },
  { id: "ta", native: "தமிழ்", english: "Tamil" },
  { id: "te", native: "తెలుగు", english: "Telugu" },
  { id: "gu", native: "ગુજરાતી", english: "Gujarati" },
  { id: "kn", native: "ಕನ್ನಡ", english: "Kannada" },
  { id: "ml", native: "മലയാളം", english: "Malayalam" },
  { id: "or", native: "ଓଡ଼ିଆ", english: "Odia" },
  { id: "as", native: "অসমীয়া", english: "Assamese" },
  { id: "ur", native: "اردو", english: "Urdu" },
];

/** @deprecated use UI_LOCALE_OPTIONS for the picker */
export const REGIONAL_LANGUAGES = UI_LOCALE_OPTIONS.filter(
  (o) => !["hi", "hi-Latn", "en-IN", "pa"].includes(o.id),
).map((o) => ({ id: o.id, hi: o.native, en: o.english }));

const UI_SWITCHER_LIVE: ReadonlySet<UiLocale> = new Set(["hi", "pa", "en-IN"]);

/** Picker tag — aligned with /safety: hi, pa, en-IN are live; others beta (not pack draft state). */
export function uiStatusTagKey(locale: UiLocale): "lang.status.live" | "lang.status.beta" {
  return UI_SWITCHER_LIVE.has(locale) ? "lang.status.live" : "lang.status.beta";
}

export function isUiSwitcherLive(locale: UiLocale): boolean {
  return UI_SWITCHER_LIVE.has(locale);
}

/** Script family for per-locale webfonts */
export type UiScriptFamily =
  | "latin"
  | "devanagari"
  | "gurmukhi"
  | "bengali"
  | "tamil"
  | "telugu"
  | "gujarati"
  | "kannada"
  | "malayalam"
  | "oriya"
  | "arabic";

export function uiScriptFamily(locale: UiLocale): UiScriptFamily {
  switch (locale) {
    case "en-IN":
    case "hi-Latn":
      return "latin";
    case "pa":
      return "gurmukhi";
    case "bn":
    case "as":
      return "bengali";
    case "ta":
      return "tamil";
    case "te":
      return "telugu";
    case "gu":
      return "gujarati";
    case "kn":
      return "kannada";
    case "ml":
      return "malayalam";
    case "or":
      return "oriya";
    case "ur":
      return "arabic";
    default:
      return "devanagari";
  }
}