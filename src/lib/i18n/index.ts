import type { Language } from "@/lib/types";
import { isLocale } from "@/lib/content/locales";
import { en, type MessageKey } from "./messages/en";
import { MESSAGE_CATALOGS, messageFromCatalog } from "./catalogs";
import type { UiLocale } from "./types";
export {
  UI_LOCALE_COOKIE,
  UI_LOCALES,
  UI_LOCALE_OPTIONS,
  REGIONAL_LANGUAGES,
  uiLocaleDir,
  uiLocaleHtmlLang,
  isEnglishUi,
  isLatinMarketingUi,
  uiStatusTagKey,
  isUiSwitcherLive,
  uiScriptFamily,
  type UiScriptFamily,
  type UiLocale,
} from "./types";
export type { MessageKey };
export { MESSAGE_CATALOGS };

const FALLBACK_CHAIN: UiLocale[] = ["hi", "en-IN"];

export function t(locale: UiLocale, key: MessageKey): string {
  const chain: UiLocale[] = [locale, ...FALLBACK_CHAIN.filter((l) => l !== locale)];
  for (const loc of chain) {
    const value = messageFromCatalog(loc, key);
    if (value !== undefined && value.length > 0) return value;
  }
  return key;
}

export function allMessageKeys(): MessageKey[] {
  return Object.keys(en) as MessageKey[];
}

export function uiLocaleToEngineLanguage(locale: UiLocale): Language {
  if (locale === "en-IN") return "english";
  if (locale === "pa") return "punjabi_hindi";
  if (locale === "bn") return "bengali_hindi";
  return "hinglish";
}

export function speechLocaleForUi(locale: UiLocale): "hi-IN" | "en-IN" | "pa-IN" | "bn-IN" {
  if (locale === "en-IN") return "en-IN";
  if (locale === "pa") return "pa-IN";
  if (locale === "bn") return "bn-IN";
  return "hi-IN";
}

const LEGACY_EN_ALIASES = new Set(["en", "english"]);

export function parseUiLocale(raw: string | null | undefined): UiLocale {
  if (!raw || !raw.trim()) return "hi";
  const normalized = raw.trim();
  if (LEGACY_EN_ALIASES.has(normalized)) return "en-IN";
  if (isLocale(normalized)) return normalized;
  return "hi";
}
