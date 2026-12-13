import type { UiLocale } from "@/lib/i18n";
import { formatDateTimeIST } from "@/lib/dates";

export type SafetyEvalLocaleRow = {
  locale: string;
  positives: number;
  negatives: number;
  recall: number;
  recallThreshold: number;
  falseStopRate: number;
  falseStopThreshold: number;
  misses: string[];
};

export type SafetyEvalReport = {
  generatedAt: string;
  setSize: number;
  locales: SafetyEvalLocaleRow[];
  criticalMisses: string[];
  pass: boolean;
};

export function localeSampleSize(row: SafetyEvalLocaleRow): number {
  return row.positives + row.negatives;
}

export function formatRecallPercent(recall: number): string {
  return `${(recall * 100).toFixed(1)}%`;
}

export function formatRatePercent(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

export function localeEvalStatus(row: SafetyEvalLocaleRow): "pass" | "fail" {
  if (row.recall < row.recallThreshold) return "fail";
  if (row.falseStopRate > row.falseStopThreshold) return "fail";
  return "pass";
}

export type SafetyEvalDisplayRow = SafetyEvalLocaleRow & {
  n: number;
  recallLabel: string;
  falseStopLabel: string;
  status: "pass" | "fail";
  lastRunIst: string;
};

export function formatEvalGeneratedAtIst(iso: string, locale: UiLocale = "en-IN"): string {
  return formatDateTimeIST(iso, locale);
}

export function buildEvalDisplayRows(report: SafetyEvalReport, locale: UiLocale = "en-IN"): SafetyEvalDisplayRow[] {
  const lastRunIst = formatEvalGeneratedAtIst(report.generatedAt, locale);
  return [...report.locales]
    .sort((a, b) => a.locale.localeCompare(b.locale))
    .map((row) => ({
      ...row,
      n: localeSampleSize(row),
      recallLabel: formatRecallPercent(row.recall),
      falseStopLabel: formatRatePercent(row.falseStopRate),
      status: localeEvalStatus(row),
      lastRunIst,
    }));
}

export function allPublishedMisses(report: SafetyEvalReport): { locale: string; utterance: string }[] {
  const out: { locale: string; utterance: string }[] = [];
  for (const row of report.locales) {
    for (const utterance of row.misses) {
      out.push({ locale: row.locale, utterance });
    }
  }
  return out;
}