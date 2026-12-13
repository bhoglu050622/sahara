import type { Locale } from "@/lib/content/locales";
import { stopRowsForLocale } from "@/lib/conversation/safety/lexicon-loader";

const MAX_KEYTERMS = 50;
const MAX_TERM_LEN = 64;

const EXERCISE_HINTS: Record<Locale, string[]> = {
  hi: ["kasrat", "ankle pump", "arm raise", "seated march", "ruko", "bas"],
  "hi-Latn": ["kasrat", "ruko", "bas", "dard", "chakkar", "haan", "nahi"],
  "en-IN": ["exercise", "stop", "wait", "pain", "dizzy", "yes", "no"],
  pa: ["ਕਸਰਤ", "ruko", "dard"],
  bn: ["কসরত", "থামুন"],
  mr: ["कसरत", "थांबा"],
  te: ["వ్యాయామం", "ఆపు"],
  ta: ["பயிற்சி", "நிறுத்து"],
  gu: ["કસરત", "થોભો"],
  kn: ["ವ್ಯಾಯಾಮ", "ನಿಲ್ಲಿಸಿ"],
  ml: ["വ്യായാമം", "നിർത്തൂ"],
  or: ["ବ୍ୟାୟାମ", "ରୁହ"],
  as: ["ব্যায়াম", "থামক"],
  ur: ["ورزش", "رُکو"],
};

function trimTerms(terms: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const t of terms) {
    const term = t.trim().slice(0, MAX_TERM_LEN);
    if (!term) continue;
    const key = term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(term);
    if (out.length >= MAX_KEYTERMS) break;
  }
  return out;
}

/** ≤50 keyterms for Saaras v4 bias (STOP + exercise hints). */
export function keytermsForLocale(locale: Locale): string[] {
  const terms: string[] = [];
  for (const row of stopRowsForLocale(locale)) {
    terms.push(row.term);
    for (const v of row.variants ?? []) terms.push(v);
  }
  terms.push(...EXERCISE_HINTS[locale]);
  terms.push("stop", "wait", "enough", "ruko", "rukiye", "bas", "theek hai", "haan", "nahi");
  return trimTerms(terms);
}