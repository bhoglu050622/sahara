import type { Bilingual } from "@/lib/conversation/exercises";
import type { Language } from "@/lib/types";
import { LOCALE_STATUS, MASTER_PROMPTS, PROMPT_PACKS } from "./packs-data";
import { isLocale, languageToLocale, type Locale } from "./locales";
import type { LocaleStatusFile, PackStatus, PromptEntry } from "./types";

export {
  isLocale,
  languageToLocale,
  LOCALES,
  type Locale,
  LANGUAGE_TO_LOCALE,
} from "./locales";
export type { LocaleStatusFile, PackStatus, PromptEntry };

export function masterPromptIds(): string[] {
  return Object.keys(MASTER_PROMPTS).sort();
}

export function getMasterPrompt(id: string) {
  const p = MASTER_PROMPTS[id];
  if (!p) throw new Error(`Unknown master prompt id: ${id}`);
  return p;
}

export function loadPromptPack(locale: Locale): Record<string, PromptEntry> {
  return PROMPT_PACKS[locale];
}

export function loadLocaleStatus(locale: Locale): LocaleStatusFile {
  return LOCALE_STATUS[locale];
}

function interpolate(template: string, params: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => params[key] ?? `{${key}}`);
}

export function fillPrompt(entry: PromptEntry, params: Record<string, string>): { display: string; spoken: string } {
  return {
    display: interpolate(entry.display, params),
    spoken: interpolate(entry.spoken, params),
  };
}

export function t(locale: Locale, id: string, params: Record<string, string> = {}): Bilingual {
  const pack = loadPromptPack(locale);
  const entry = pack[id];
  if (!entry) throw new Error(`Missing prompt ${id} for locale ${locale}`);
  const filled = fillPrompt(entry, params);
  return { roman: filled.display, deva: filled.spoken };
}

export function speakForLocale(line: Bilingual, locale: Locale): string {
  if (locale === "en-IN" || locale === "hi-Latn") return line.roman;
  return line.deva || line.roman;
}

export function canSelectCallLocale(locale: Locale, opts: { simulator: boolean }): boolean {
  const { status } = loadLocaleStatus(locale);
  if (opts.simulator) return true;
  return status === "live" || status === "voiced" || status === "reviewed";
}

export function localeFromElder(callLocale: string | undefined, language: Language): Locale {
  if (callLocale && isLocale(callLocale)) return callLocale;
  return languageToLocale(language);
}

export function placeholdersInTemplate(template: string): string[] {
  const keys = new Set<string>();
  for (const m of template.matchAll(/\{(\w+)\}/g)) keys.add(m[1]);
  return [...keys].sort();
}