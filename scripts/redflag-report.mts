#!/usr/bin/env tsx
/**
 * Run red-flag eval fixture → public/safety-eval.json; --check enforces recall / false-stop gates.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { detect, CRITICAL_PROBE } from "../src/lib/conversation/safety/detect";
import { DEFAULT_RECALL, MAX_FALSE_STOP, THRESHOLDS } from "../src/lib/conversation/safety/types";
import type { Locale } from "../src/lib/content/locales";
import { isLocale } from "../src/lib/content/locales";

const CHECK = process.argv.includes("--check");
const ROOT = join(process.cwd());

type EvalRow = {
  id: string;
  utterance: string;
  locale: string;
  label: string;
  expected_tier: number;
  expected_category: string;
  critical: boolean;
};

function parseEvalCsv(path: string): EvalRow[] {
  const raw = readFileSync(path, "utf8");
  const lines = raw.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("id,"));
  return lines.map((line) => {
    const m = line.match(/^([^,]+),"((?:[^"]|"")*)",([^,]+),([^,]+),([^,]+),([^,]+),([^,]*)$/);
    if (!m) throw new Error(`Bad eval line: ${line.slice(0, 80)}`);
    return {
      id: m[1]!,
      utterance: m[2]!.replace(/""/g, '"'),
      locale: m[3]!,
      label: m[4]!,
      expected_tier: Number(m[5]),
      expected_category: m[6]!,
      critical: m[7] === "1",
    };
  });
}

function runEval(rows: EvalRow[]) {
  const byLocale: Record<string, { tp: number; fn: number; fp: number; tn: number; misses: { id: string; utterance: string }[] }> = {};
  const criticalMisses: { utterance: string }[] = [];

  for (const row of rows) {
    const loc = row.locale as Locale;
    const callLocale = isLocale(loc) ? loc : "hi";
    const match = detect(row.utterance, [], callLocale, { includeSharpPain: true, includeTier2: true });
    // Positive tier 1: hit if tier-1 match (confirm counts) or tier-2+ with symptom
    const isPositive = row.label === "positive_tier1";
    const isNegative = row.label.startsWith("negative");
    const hit = isPositive && match !== null && (match.tier === 1 || match.needsConfirm);
    const falseStop = isNegative && match !== null && match.tier === 1 && !match.needsConfirm;

    if (!byLocale[row.locale]) byLocale[row.locale] = { tp: 0, fn: 0, fp: 0, tn: 0, misses: [] };
    const bucket = byLocale[row.locale]!;

    if (isPositive) {
      if (hit) bucket.tp += 1;
      else {
        bucket.fn += 1;
        bucket.misses.push({ id: row.id, utterance: row.utterance });
      }
    } else if (isNegative) {
      if (falseStop) bucket.fp += 1;
      else bucket.tn += 1;
    }

    if (row.critical && isPositive && !hit) criticalMisses.push({ utterance: row.utterance });
  }

  for (const probe of CRITICAL_PROBE) {
    const m = detect(probe.utterance, [], "hi", { includeSharpPain: true, includeTier2: true });
    if (!m) criticalMisses.push({ utterance: probe.utterance });
  }

  const locales = Object.keys(byLocale).sort();
  const localeStats = locales.map((locale) => {
    const b = byLocale[locale]!;
    const positives = b.tp + b.fn;
    const negatives = b.fp + b.tn;
    const recall = positives ? b.tp / positives : 1;
    const falseStop = negatives ? b.fp / negatives : 0;
    const threshold = THRESHOLDS[locale]?.recall ?? DEFAULT_RECALL;
    return {
      locale,
      positives,
      negatives,
      recall: Math.round(recall * 1000) / 1000,
      recallThreshold: threshold,
      falseStopRate: Math.round(falseStop * 1000) / 1000,
      falseStopThreshold: MAX_FALSE_STOP,
      misses: b.misses.slice(0, 25),
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    setSize: rows.length,
    locales: localeStats,
    criticalMisses,
    pass: localeStats.every((l) => l.recall >= l.recallThreshold && l.falseStopRate <= MAX_FALSE_STOP) && criticalMisses.length === 0,
  };
}

const fixture = join(ROOT, "tests/fixtures/redflag-eval.csv");
const rows = parseEvalCsv(fixture);
const report = runEval(rows);

const outDir = join(ROOT, "public");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "safety-eval.json"), JSON.stringify(report, null, 2) + "\n");
console.log(`safety-eval.json: ${rows.length} rows, pass=${report.pass}`);

if (CHECK && !report.pass) {
  console.error("Safety eval thresholds failed:");
  for (const l of report.locales) {
    if (l.recall < l.recallThreshold || l.falseStopRate > MAX_FALSE_STOP) {
      console.error(`  ${l.locale}: recall ${l.recall} (need ${l.recallThreshold}), false-stop ${l.falseStopRate}`);
    }
  }
  if (report.criticalMisses.length) console.error(`  critical misses: ${report.criticalMisses.length}`);
  process.exit(1);
}