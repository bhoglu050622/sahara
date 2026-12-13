import type { Locale } from "@/lib/content/locales";
import type { RedFlagCategory } from "@/lib/types";

export type SafetyTier = 1 | 2;

export type LexiconCategory = RedFlagCategory | "stroke" | "post_op" | "nausea" | "palpitations" | "low_sugar" | "stop";

export interface LexiconRow {
  term: string;
  variants: string[];
  category: LexiconCategory;
  tier: SafetyTier;
  stopOnly: boolean;
}

export interface SafetyMatch {
  tier: SafetyTier;
  category: RedFlagCategory;
  term: string;
  quote: string;
  confidence: number;
  needsConfirm: boolean;
  locale: Locale | "en-net";
}

export const THRESHOLDS: Record<string, { recall: number }> = {
  hi: { recall: 0.98 },
  "hi-Latn": { recall: 0.98 },
  "en-IN": { recall: 0.98 },
  pa: { recall: 0.95 },
};

export const DEFAULT_RECALL = 0.9;
export const MAX_FALSE_STOP = 0.05;