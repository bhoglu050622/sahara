import type { Locale } from "@/lib/content/locales";
import { LOCALES } from "@/lib/content/locales";
import { BOOST_TERMS } from "./boost-terms";
import { LEXICON_DATA } from "./lexicon-data";
import type { LexiconRow } from "./types";

export function allLexiconRows(): Map<Locale, LexiconRow[]> {
  const cached = new Map<Locale, LexiconRow[]>();
  for (const locale of LOCALES) {
    const raw = LEXICON_DATA[locale] ?? [];
    cached.set(
      locale,
      raw.map((r) => ({
        term: r.term,
        variants: r.variants ?? [],
        category: r.category,
        tier: r.tier,
        stopOnly: r.stopOnly,
      })),
    );
  }
  return cached;
}

export function mergedSafetyRows(): LexiconRow[] {
  const seen = new Set<string>();
  const out: LexiconRow[] = [];
  for (const row of BOOST_TERMS) {
    if (row.stopOnly) continue;
    const key = `${row.tier}:${row.category}:${row.term}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(row);
    }
  }
  for (const [, rows] of allLexiconRows()) {
    for (const row of rows) {
      if (row.stopOnly) continue;
      const key = `${row.tier}:${row.category}:${row.term}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(row);
    }
  }
  return out;
}

export function stopRowsForLocale(locale: Locale): LexiconRow[] {
  return (allLexiconRows().get(locale) ?? []).filter((r) => r.stopOnly || r.category === "stop");
}

export function allStopRows(): LexiconRow[] {
  const seen = new Set<string>();
  const out: LexiconRow[] = [];
  for (const row of BOOST_TERMS.filter((r) => r.stopOnly || r.category === "stop")) {
    if (!seen.has(row.term)) {
      seen.add(row.term);
      out.push(row);
    }
  }
  for (const locale of LOCALES) {
    for (const row of stopRowsForLocale(locale)) {
      if (seen.has(row.term)) continue;
      seen.add(row.term);
      out.push(row);
    }
  }
  const en = allLexiconRows().get("en-IN") ?? [];
  for (const row of en.filter((r) => r.stopOnly || r.category === "stop")) {
    if (!seen.has(row.term)) {
      seen.add(row.term);
      out.push(row);
    }
  }
  return out;
}