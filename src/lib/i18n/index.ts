import type { Language } from "@/lib/types";
import { en, type MessageKey } from "./messages/en";
import { hi } from "./messages/hi";
import type { UiLocale } from "./types";
export { UI_LOCALE_COOKIE, REGIONAL_LANGUAGES, type UiLocale } from "./types";
export type { MessageKey };

const tables = { hi, en } as const;

export function t(locale: UiLocale, key: MessageKey): string {
  return tables[locale][key] ?? tables.hi[key] ?? key;
}

export function allMessageKeys(): MessageKey[] {
  return Object.keys(en) as MessageKey[];
}

export function uiLocaleToEngineLanguage(locale: UiLocale): Language {
  return locale === "en" ? "english" : "hinglish";
}

export function speechLocaleForUi(locale: UiLocale): "hi-IN" | "en-IN" {
  return locale === "en" ? "en-IN" : "hi-IN";
}

export function parseUiLocale(raw: string | null | undefined): UiLocale {
  return raw === "en" ? "en" : "hi";
}