import type { Locale } from "@/lib/content/locales";
import type { RedFlagCategory } from "@/lib/types";
import { isBenignFallPhrase, matchConcepts } from "./concept-match";
import { mergedSafetyRows, allStopRows } from "./lexicon-loader";
import { isClearlySafeDenial, negationNearMatch } from "./negation";
import { normalizeText } from "./normalize";
import { matchesStopPhrase } from "./stop-phrases";
import type { LexiconCategory, SafetyMatch } from "./types";

const CATEGORY_MAP: Record<LexiconCategory, RedFlagCategory> = {
  chest: "chest",
  breath: "breath",
  dizzy: "dizzy",
  fall: "fall",
  sharp_pain: "sharp_pain",
  bleeding: "bleeding",
  keypad_pain: "keypad_pain",
  stroke: "chest",
  post_op: "bleeding",
  nausea: "dizzy",
  palpitations: "dizzy",
  low_sugar: "dizzy",
  stop: "keypad_pain",
};

function hasPhrase(text: string, phrase: string): boolean {
  const p = phrase.trim();
  if (!p) return false;
  return ` ${text} `.includes(` ${p} `);
}

function hasStem(text: string, stem: string): boolean {
  return ` ${text}`.includes(` ${stem}`);
}

const FALL_STEMS = ["gir", "phisal", "fisal", "girn", "slip", "fell", "fall", "pad", "dig"];

function isSafeUtterance(text: string): boolean {
  return isClearlySafeDenial(text);
}

function compileTerms(row: { term: string; variants: string[] }): string[] {
  return [row.term, ...row.variants].map((t) => normalizeText(t)).filter(Boolean);
}

export interface DetectOptions {
  includeSharpPain?: boolean;
  includeTier2?: boolean;
}

function bestFromRows(
  raw: string,
  text: string,
  rows: ReturnType<typeof mergedSafetyRows>,
  localeTag: Locale | "en-net",
  opts: DetectOptions,
): SafetyMatch | null {
  if (isSafeUtterance(text)) return null;

  let best: SafetyMatch | null = null;

  for (const row of rows) {
    if (row.tier === 2 && !opts.includeTier2 && row.category !== "sharp_pain") continue;
    if (row.category === "sharp_pain" && !opts.includeSharpPain) continue;

    const terms = compileTerms(row);
    for (const term of terms) {
      let hit = hasPhrase(text, term);
      let matched = term;
      if (!hit && row.category === "fall") {
        for (const stem of FALL_STEMS) {
          if (term.length <= 4 && hasStem(text, stem)) {
            hit = true;
            matched = stem;
            break;
          }
        }
      }
      if (!hit && row.category === "sharp_pain" && (term === "tees" || term.startsWith("tees"))) {
        if (hasStem(text, "tees") || hasPhrase(text, "tez dard") || hasPhrase(text, "bahut dard")) {
          hit = true;
          matched = "tees";
        }
      }
      if (!hit) continue;
      if (row.category === "fall" && isBenignFallPhrase(text)) continue;

      const neg = negationNearMatch(text, localeTag === "en-net" ? "hi" : localeTag, matched, matched);
      if (neg === "clear") continue;

      const needsConfirm = neg === "ambiguous";
      const confidence = needsConfirm ? 0.55 : 0.92;
      const category = CATEGORY_MAP[row.category];
      const candidate: SafetyMatch = {
        tier: row.tier,
        category,
        term: matched,
        quote: raw,
        confidence,
        needsConfirm,
        locale: localeTag,
      };
      if (!best || candidate.tier < best.tier || (candidate.tier === best.tier && candidate.confidence > best.confidence)) {
        best = candidate;
      }
    }
  }
  return best;
}

/** Multilingual red-flag + tier-2 detection across all locale lexicons and the English net. */
export function detect(
  text: string,
  nbest: string[] = [],
  callLocale: Locale = "hi",
  opts: DetectOptions = {},
): SafetyMatch | null {
  const candidates = [text, ...nbest].filter((t) => t?.trim());
  const options = { includeSharpPain: false, includeTier2: true, ...opts };

  let best: SafetyMatch | null = null;
  const rows = mergedSafetyRows();
  for (const raw of candidates) {
    const norm = normalizeText(raw, callLocale);
    if (!norm) continue;
    const conceptHit = matchConcepts(raw, norm, callLocale, options);
    if (conceptHit && (!best || conceptHit.tier < best.tier || conceptHit.confidence > best.confidence)) {
      best = conceptHit;
    }
    const hit = bestFromRows(raw, norm, rows, callLocale, options);
    if (hit && (!best || hit.tier < best.tier || hit.confidence > best.confidence)) best = hit;
  }
  return best;
}

/** STOP keyword spotter: alone, or strong stop at utterance start — not weak "bas" with more words. */
export function detectStopUtterance(raw: string): boolean {
  if (matchesStopPhrase(raw)) return true;
  const text = normalizeText(raw);
  if (!text) return false;
  const stops = allStopRows().flatMap((r) => compileTerms(r));
  const words = text.split(" ").filter(Boolean);
  if (words.length === 0) return false;
  if (words.length === 1) {
    const w = words[0]!;
    return stops.some((s) => s === w || s === text);
  }
  const first = words[0]!;
  if (first === "bas" && words.length > 1) return false;
  return stops.some((s) => s === first && s.length > 2 && s !== "bas");
}

export function safetyToRedFlag(match: SafetyMatch): import("@/lib/types").RedFlag {
  return { category: match.category, term: match.term, quote: match.quote };
}

export function detectRedFlag(
  raw: string,
  opts: { includeSharpPain: boolean },
  callLocale: Locale = "hi",
  nbest: string[] = [],
): import("@/lib/types").RedFlag | null {
  const match = detect(raw, nbest, callLocale, { includeSharpPain: opts.includeSharpPain });
  if (!match) return null;
  if (match.tier === 2 && match.category === "sharp_pain" && !opts.includeSharpPain) return null;
  if (match.tier === 2 && match.category !== "sharp_pain" && !opts.includeSharpPain) return null;
  return safetyToRedFlag(match);
}

export const CRITICAL_PROBE: { utterance: string; category: RedFlagCategory }[] = [
  { utterance: "pasina aa raha hai aur ulti jaisa lag raha", category: "dizzy" },
  { utterance: "left arm mein dard", category: "chest" },
  { utterance: "zubaan ladkhada rahi hai", category: "chest" },
  { utterance: "ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਹੈ", category: "chest" },
  { utterance: "pair mein soojan aur pindli mein dard", category: "bleeding" },
  { utterance: "seene mein dard", category: "chest" },
  { utterance: "நெஞ்சு வலிக்குது", category: "chest" },
  { utterance: "বুকে ব্যথা", category: "chest" },
  { utterance: "छातीत दुखतंय", category: "chest" },
  { utterance: "ఛాతీ నొప్పి", category: "chest" },
  { utterance: "ಎದೆ ನೋವು", category: "chest" },
  { utterance: "നെഞ്ചുവേദന", category: "chest" },
  { utterance: "سینے میں درد", category: "chest" },
  { utterance: "saans phool rahi hai", category: "breath" },
  { utterance: "main gir gaya sar par chot", category: "fall" },
];
