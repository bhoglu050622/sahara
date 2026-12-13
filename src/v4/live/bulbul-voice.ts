import "server-only";
import { loadVoices } from "@/lib/speech/voices";
import type { Locale } from "@/lib/content/locales";
import type { TtsLocale } from "./lang";

/** Locales whose content pack has no Bulbul voice → nearest Bulbul voice. */
const BULBUL_FALLBACK: Partial<Record<TtsLocale, TtsLocale>> = { ur: "hi", as: "bn" };

export function resolveBulbulVoice(locale: TtsLocale) {
  const use = BULBUL_FALLBACK[locale] ?? locale;
  try {
    const v = loadVoices(use as Locale).bulbul;
    return v ? { ...v, locale: use } : null;
  } catch {
    return null;
  }
}
