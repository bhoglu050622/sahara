import type { PainLevel, RedFlag } from "@/lib/types";
import type { Locale } from "@/lib/content/locales";
import { intentVocab } from "@/lib/content/terms";
import { detect as detectSafety } from "./safety/detect";
import { normalize, normalizeText } from "./safety/normalize";

export { normalize, normalizeText };

/** Whole-word / whole-phrase containment, so "na" does not match inside "naam". */
export function hasPhrase(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

function compile(phrases: string[]): string[] {
  return Array.from(new Set(phrases.map(normalize))).filter(Boolean);
}

function firstMatch(text: string, phrases: string[]): string | null {
  for (const p of phrases) if (hasPhrase(text, p)) return p;
  return null;
}

const GLOBAL_YES = compile([
  "ok", "okay", "okk", "yes", "yeah", "yep", "sure", "ready", "fine", "good",
  "haan", "han", "haa", "ha", "haanji", "hanji", "haan ji", "ha ji", "ji", "jee", "theek", "thik", "theek hai", "thik hai",
  "हाँ", "हा", "हाँ जी", "जी", "ठीक", "ठीक है",
]);

const GLOBAL_NO_STRONG = compile(["nahi", "nahin", "nai", "no", "nope", "mat", "नहीं", "नही", "मत"]);

const GLOBAL_NO_WEAK = compile(["na", "naa", "ना"]);

const GLOBAL_LATER = compile([
  "later", "not now", "busy", "kal", "abhi nahi", "abhi nahin", "baad mein", "baad me", "phir kabhi",
  "अभी नहीं", "बाद में", "कल",
]);

const GLOBAL_PAIN_LOW = compile(["kam", "kum", "halka", "halki", "low", "less", "no pain", "none", "theek", "कम", "हल्का", "नहीं", "ठीक है"]);
const GLOBAL_PAIN_MEDIUM = compile(["thoda", "thora", "thodi", "medium", "some", "little", "kuch", "थोड़ा", "कुछ"]);
const GLOBAL_PAIN_HIGH = compile(["bahut", "bahot", "zyada", "jyada", "tez", "high", "severe", "बहुत", "ज्यादा", "तेज"]);

function vocab(locale: Locale) {
  const v = intentVocab(locale);
  return {
    yes: compile([...GLOBAL_YES, ...v.yes]),
    noStrong: compile([...GLOBAL_NO_STRONG, ...v.noStrong]),
    noWeak: compile([...GLOBAL_NO_WEAK, ...v.noWeak]),
    later: compile([...GLOBAL_LATER, ...v.later]),
    painLow: compile([...GLOBAL_PAIN_LOW, ...v.painLow]),
    painMedium: compile([...GLOBAL_PAIN_MEDIUM, ...v.painMedium]),
    painHigh: compile([...GLOBAL_PAIN_HIGH, ...v.painHigh]),
    discomfort: compile(v.feedbackDiscomfort),
    stop: compile(v.feedbackStop),
    mildQualifiers: compile(v.mildQualifiers),
    painWords: compile(v.painWords),
    noPain: compile(v.feedbackFine),
    fineExtra: compile(v.feedbackFine),
  };
}

export type YesNo = "yes" | "no" | "later";

/** Classifies a reply to a yes/no question. "Later" beats "no" beats "yes". */
export function matchYesNo(raw: string, locale: Locale = "hi"): YesNo | null {
  const text = normalize(raw);
  if (!text) return null;
  const V = vocab(locale);
  if (firstMatch(text, V.later)) return "later";
  const yes = firstMatch(text, V.yes);
  if (firstMatch(text, V.noStrong)) return "no";
  if (firstMatch(text, V.noWeak)) return yes ? "yes" : "no";
  return yes ? "yes" : null;
}

const PAIN_LOW_EXPLICIT_GLOBAL = compile([
  "kam", "kum", "halka", "halki", "low", "less", "koi dard nahi", "dard nahi", "zyada nahi", "jyada nahi", "bahut nahi",
  "कम", "हल्का", "कोई दर्द नहीं", "दर्द नहीं",
]);

/** Maps "kam / thoda / bahut" (and many variants) to a pain level. */
export function matchPain(raw: string, locale: Locale = "hi"): PainLevel | null {
  const text = normalize(raw);
  if (!text) return null;
  const V = vocab(locale);
  const lowExplicit = compile([...PAIN_LOW_EXPLICIT_GLOBAL, ...V.painLow]);
  if (firstMatch(text, lowExplicit)) return "low";
  if (firstMatch(text, V.painHigh)) return "high";
  if (firstMatch(text, V.painMedium)) return "medium";
  if (firstMatch(text, V.painLow)) return "low";
  return null;
}

/**
 * Safety-first red-flag detection (delegates to safety/detect).
 * Tier 1 always returns; tier-2 sharp pain only when `includeSharpPain`.
 */
export function detectRedFlag(
  raw: string,
  opts: { includeSharpPain: boolean },
  callLocale: Locale = "hi",
  nbest: string[] = [],
): RedFlag | null {
  const match = detectSafety(raw, nbest, callLocale, {
    includeSharpPain: opts.includeSharpPain,
    includeTier2: opts.includeSharpPain,
  });
  if (!match) return null;
  if (match.tier === 2 && !opts.includeSharpPain) return null;
  return {
    category: match.category,
    term: match.term,
    quote: match.quote,
    tier: match.tier,
    needsConfirm: match.needsConfirm,
  };
}

export { detectSafety as detectRedFlagFull };

export type Feedback = "fine" | "mild" | "pain_unspecified" | "discomfort" | "stop";

/** Classifies the answer to "Theek laga? Koi dard?" (red flags are checked separately, first). */
export function matchFeedback(raw: string, locale: Locale = "hi"): Feedback | null {
  const text = normalize(raw);
  if (!text) return null;
  const V = vocab(locale);
  const mentionsPain = !!firstMatch(text, V.painWords);
  const mild = !!firstMatch(text, V.mildQualifiers);
  const noPainPhrases = compile([
    "koi dard nahi",
    "dard nahi",
    "कोई दर्द नहीं",
    "दर्द नहीं",
    ...V.noPain.filter((p) => !["nahi", "nahin", "nai", "no", "नहीं", "ना"].includes(p)),
  ]);
  if (mentionsPain && mild) return "mild";
  if (firstMatch(text, V.discomfort)) return mild ? "mild" : "discomfort";
  if (firstMatch(text, noPainPhrases)) return "fine";
  if (firstMatch(text, V.stop)) return "stop";
  if (mentionsPain) return "pain_unspecified";
  if (firstMatch(text, V.noPain) || firstMatch(text, V.fineExtra)) return "fine";
  if (matchYesNo(text, locale) === "yes") return "fine";
  return null;
}

/** "Dard thoda hai ya bahut?" — follow-up when pain was mentioned without a severity. */
export function matchPainSeverity(raw: string, locale: Locale = "hi"): "mild" | "severe" | null {
  const level = matchPain(raw, locale);
  if (level === "high") return "severe";
  if (level === "medium" || level === "low") return "mild";
  return null;
}