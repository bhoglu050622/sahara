import type { Locale } from "./locales";

export function stripPlaceholders(s: string): string {
  return s.replace(/\{\w+\}/g, " ").trim();
}

export function hasLatinWord(s: string): boolean {
  return /\b[A-Za-z]{2,}\b/.test(stripPlaceholders(s));
}

/** Returns true when spoken text mixes scripts the locale must not use. */
const DEVA_PUNCT = /[\u0964\u0965]/g;

/** Devanagari letters (excluding shared danda / double-danda used in Gurmukhi too). */
export function devanagariLetters(text: string): boolean {
  const bare = text.replace(DEVA_PUNCT, "");
  return /[\u0900-\u097F]/.test(bare);
}

export function forbiddenScriptMix(locale: Locale, spoken: string): boolean {
  const bare = stripPlaceholders(spoken);
  const latinWord = hasLatinWord(bare);
  if (devanagariLetters(bare) && !["hi", "mr"].includes(locale)) return true;
  if (locale === "pa" && latinWord) return true;
  if (locale === "hi-Latn" || locale === "en-IN") return false;
  if (["bn", "as", "te", "ta", "gu", "kn", "ml", "or", "ur"].includes(locale) && latinWord) return true;
  return false;
}