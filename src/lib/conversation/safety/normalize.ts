import type { Locale } from "@/lib/content/locales";

const DIGIT_WORDS: Record<string, string> = {
  ek: "1",
  do: "2",
  teen: "3",
  char: "4",
  paanch: "5",
  chhe: "6",
  saat: "7",
  aath: "8",
  nau: "9",
  das: "10",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
};

/** NFC, lowercase Latin, script cleanup, repeat collapse, spoken digit → numeral. */
export function normalizeText(input: string, locale?: Locale): string {
  void locale;
  let text = input
    .normalize("NFC")
    .toLowerCase()
    .replace(/\u095C/g, "\u0921\u093C")
    .replace(/\u095D/g, "\u0922\u093C")
    .replace(/\u095B/g, "\u091C\u093C")
    .replace(/\u0958/g, "\u0915\u093C")
    .replace(/\u095E/g, "\u092B\u093C")
    .replace(/\u0901/g, "\u0902")
    .replace(/\u093C/g, "")
    .replace(/[\u064A\u06CC]/g, "\u06CC")
    .replace(/[\u0643\u06A9]/g, "\u06A9")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  for (const [word, digit] of Object.entries(DIGIT_WORDS)) {
    text = text.replace(new RegExp(`\\b${word}\\b`, "g"), digit);
  }

  text = text.replace(/(.)\1{2,}/g, "$1$1");
  return text;
}

/** @deprecated use normalizeText — kept for intent matchers */
export function normalize(input: string): string {
  return normalizeText(input, "hi");
}