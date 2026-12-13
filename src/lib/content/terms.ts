import type { Condition } from "@/lib/types";
import type { Bilingual } from "@/lib/conversation/exercises";
import { CONDITION_LABELS, COUNT_WORDS, ORDINALS, EXERCISES, type Exercise } from "@/lib/conversation/exercises";
import { salutationDeva, spokenTime } from "@/lib/conversation/language";
import { TERMS_PACKS } from "./terms-data";
import type { TermPair, TermsFile } from "./terms-types";
import type { Locale } from "./locales";

const warned = new Set<string>();

function warnMissing(locale: Locale, what: string) {
  const key = `${locale}:${what}`;
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`[content] missing ${what} for locale ${locale}, using hi fallback`);
}

export function loadTerms(locale: Locale): TermsFile {
  const t = TERMS_PACKS[locale];
  if (t) return t;
  warnMissing(locale, "terms.json");
  return TERMS_PACKS.hi;
}

function pair(p: TermPair): Bilingual {
  return { roman: p.display, deva: p.spoken };
}

export function salutationFor(locale: Locale, roman: string): Bilingual {
  const terms = loadTerms(locale);
  const hit = terms.salutations[roman];
  if (hit) return pair(hit);
  if (locale === "hi" || locale === "mr") {
    return { roman, deva: salutationDeva(roman) };
  }
  return { roman, deva: roman };
}

export function greetingForLocale(locale: Locale): Bilingual {
  return pair(loadTerms(locale).greeting);
}

export function praiseForLocale(locale: Locale): Bilingual {
  return pair(loadTerms(locale).praise);
}

export function bodyPartForLocale(locale: Locale, condition: Condition): Bilingual {
  const terms = loadTerms(locale);
  const hit = terms.bodyParts[condition];
  if (hit) return pair(hit);
  return CONDITION_LABELS[condition].bodyPart;
}

export function ordinalForLocale(locale: Locale, index: number, isLast: boolean): Bilingual {
  const terms = loadTerms(locale);
  const ordinals = terms.ordinals.length ? terms.ordinals : ORDINALS.map((o) => ({ display: o.roman, spoken: o.deva }));
  if (isLast) return pair(ordinals[3] ?? ordinals[ordinals.length - 1]!);
  return pair(ordinals[index] ?? ordinals[3]!);
}

export function countWordForLocale(locale: Locale, n: number): Bilingual {
  const terms = loadTerms(locale);
  const words = terms.countWords.length ? terms.countWords : COUNT_WORDS.map((w) => ({ display: w.roman, spoken: w.deva }));
  const w = words[n - 1] ?? words[0]!;
  return pair(w);
}

export function exerciseForLocale(locale: Locale, id: string): Exercise | null {
  const base = EXERCISES[id];
  if (!base) return null;
  const terms = loadTerms(locale);
  const hit = terms.exercises[id];
  if (!hit) return base;
  return {
    ...base,
    name: { roman: hit.display, deva: hit.spoken },
    instruction: { roman: hit.instruction.display, deva: hit.instruction.spoken },
  };
}

export function localizedExerciseList(locale: Locale, ids: string[]): Exercise[] {
  return ids.map((id) => exerciseForLocale(locale, id) ?? EXERCISES[id]).filter(Boolean);
}

/** Locale-aware time phrases; hi uses legacy spokenTime for byte-identical golden paths. */
export function tomorrowPhrases(locale: Locale, callTime: string): {
  timePhrase: string;
  timePhraseDeva: string;
  timeCap: string;
  timeDevaSuffix: string;
  timeDevaClause: string;
} {
  if (locale === "hi") {
    const spoken = spokenTime(callTime);
    const hour = parseInt(callTime.split(":")[0] ?? "7", 10);
    const tm =
      hour < 12
        ? { roman: `kal subah ${spoken.roman}`, deva: `कल सुबह ${spoken.deva}` }
        : { roman: `kal ${spoken.roman}`, deva: `कल ${spoken.deva}` };
    return {
      timePhrase: tm.roman,
      timePhraseDeva: tm.deva,
      timeCap: tm.roman.charAt(0).toUpperCase() + tm.roman.slice(1),
      timeDevaSuffix: `${spokenTime(callTime).deva} फिर कॉल करूँ?`,
      timeDevaClause: `${spokenTime(callTime).deva} बात करते हैं।`,
    };
  }
  const terms = loadTerms(locale);
  const hour = parseInt(callTime.split(":")[0] ?? "7", 10);
  const tm = hour < 12 ? terms.time.tomorrowMorning : terms.time.tomorrow;
  return {
    timePhrase: tm.display,
    timePhraseDeva: tm.spoken,
    timeCap: tm.display.charAt(0).toUpperCase() + tm.display.slice(1),
    timeDevaSuffix: terms.time.tomorrowConfirmSuffix.spoken,
    timeDevaClause: terms.time.tomorrowYesClause.spoken,
  };
}

export function spokenTimeLocalized(locale: Locale, hhmm: string): Bilingual {
  if (locale === "hi" || locale === "mr") return spokenTime(hhmm);
  const spoken = spokenTime(hhmm);
  return spoken;
}

export function intentVocab(locale: Locale): TermsFile["intents"] {
  return loadTerms(locale).intents;
}

export function resetTermsWarningsForTests() {
  warned.clear();
}