import type { Language } from "@/lib/types";

export const LOCALES = [
  "hi",
  "hi-Latn",
  "en-IN",
  "pa",
  "bn",
  "mr",
  "te",
  "ta",
  "gu",
  "kn",
  "ml",
  "or",
  "as",
  "ur",
] as const;

export type Locale = (typeof LOCALES)[number];

export const LANGUAGE_TO_LOCALE: Record<Language, Locale> = {
  hindi: "hi",
  hinglish: "hi-Latn",
  english: "en-IN",
  bengali_hindi: "bn",
  punjabi_hindi: "pa",
};

export function languageToLocale(language: Language): Locale {
  return LANGUAGE_TO_LOCALE[language] ?? "hi";
}

/** Best-effort legacy `language` field when saving a call locale from the profile form. */
export function localeToLanguage(locale: Locale): Language {
  const hit = (Object.entries(LANGUAGE_TO_LOCALE) as [Language, Locale][]).find(([, l]) => l === locale);
  return hit?.[0] ?? "hindi";
}

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}