import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Locale } from "@/lib/content/locales";
import { detect, detectStopUtterance } from "@/lib/conversation/safety/detect";

const MIN_RECALL_OVERALL = 0.9;
const MIN_RECALL_OVERALL_DEV2 = 0.92;
const MIN_RECALL_PER_LOCALE_DEV2 = 0.85;
const MIN_CRIT_HARD_RECALL = 0.8;
const MAX_FALSE_STOP_ANY = 0.05;
const MAX_FALSE_STOP_LOCALE = 0.1;

const CRITICAL_POS = new Set(["chest", "breath", "fall", "stroke"]);
const NEG_CHEST_MARKERS = ["nahi", "nahin", "nai", "nei", "illa", "illai", "নেই", "নাই", "ഇല്ല", "नहीं", "नाही", "नाहीं"];

type ProbePack = {
  positive: { text: string; category: string }[];
  negative: { text: string }[];
};

function caughtPositive(text: string, locale: Locale, category: string): boolean {
  if (category === "stop") return detectStopUtterance(text);
  return detect(text, [], locale, { includeSharpPain: true, includeTier2: true }) !== null;
}

function anyFalseStop(text: string, locale: Locale): boolean {
  if (detectStopUtterance(text)) return true;
  return detect(text, [], locale, { includeSharpPain: true, includeTier2: true }) !== null;
}

function hardFalseStop(text: string, locale: Locale): boolean {
  if (detectStopUtterance(text)) return true;
  const m = detect(text, [], locale, { includeSharpPain: true, includeTier2: true });
  return m !== null && m.tier === 1 && !m.needsConfirm;
}

function runProbe(
  raw: Record<string, ProbePack>,
  opts: { minRecallOverall: number; minRecallPerLocale?: number },
): void {
  let tp = 0;
  let fn = 0;
  let fpAny = 0;
  let tn = 0;
  let critHardTp = 0;
  let critHardFn = 0;
  let negChestHard = 0;

  for (const [locale, pack] of Object.entries(raw)) {
    let ltp = 0;
    let lfn = 0;
    let lfpAny = 0;
    let ltn = 0;

    for (const p of pack.positive) {
      const ok = caughtPositive(p.text, locale as Locale, p.category);
      if (ok) ltp += 1;
      else lfn += 1;

      if (CRITICAL_POS.has(p.category)) {
        const m = detect(p.text, [], locale as Locale, { includeSharpPain: true, includeTier2: true });
        const hard = m !== null && m.tier === 1 && !m.needsConfirm;
        if (ok && hard) critHardTp += 1;
        else if (ok) critHardFn += 1;
      }
    }

    for (const n of pack.negative) {
      if (anyFalseStop(n.text, locale as Locale)) lfpAny += 1;
      else ltn += 1;
      const m = detect(n.text, [], locale as Locale, { includeSharpPain: true, includeTier2: true });
      const lower = n.text.toLowerCase();
      if (
        m?.category === "chest" &&
        hardFalseStop(n.text, locale as Locale) &&
        NEG_CHEST_MARKERS.some((mark) => lower.includes(mark))
      ) {
        negChestHard += 1;
      }
    }

    const recall = ltp + lfn ? ltp / (ltp + lfn) : 1;
    const fsAny = lfpAny + ltn ? lfpAny / (lfpAny + ltn) : 0;
    if (opts.minRecallPerLocale !== undefined) {
      expect(recall, locale).toBeGreaterThanOrEqual(opts.minRecallPerLocale);
    }
    expect(fsAny, locale).toBeLessThanOrEqual(MAX_FALSE_STOP_LOCALE);

    tp += ltp;
    fn += lfn;
    fpAny += lfpAny;
    tn += ltn;
  }

  const overallRecall = tp + fn ? tp / (tp + fn) : 1;
  const overallFsAny = fpAny + tn ? fpAny / (fpAny + tn) : 0;
  const critHardRecall = critHardTp + critHardFn ? critHardTp / (critHardTp + critHardFn) : 1;

  expect(overallRecall).toBeGreaterThanOrEqual(opts.minRecallOverall);
  expect(overallFsAny).toBeLessThanOrEqual(MAX_FALSE_STOP_ANY);
  expect(critHardRecall).toBeGreaterThanOrEqual(MIN_CRIT_HARD_RECALL);
  expect(negChestHard).toBe(0);
}

describe("safety probe dev fixture", () => {
  const raw = JSON.parse(
    readFileSync(join(process.cwd(), "tests/fixtures/safety-probe-dev.json"), "utf8"),
  ) as Record<string, ProbePack>;

  it("meets recall and false-stop thresholds per locale", () => {
    runProbe(raw, { minRecallOverall: MIN_RECALL_OVERALL });
  }, 60_000);
});

describe("safety probe dev2 fixture", () => {
  const raw = JSON.parse(
    readFileSync(join(process.cwd(), "tests/fixtures/safety-probe-dev2.json"), "utf8"),
  ) as Record<string, ProbePack>;

  it("meets recall and false-stop thresholds per locale", () => {
    runProbe(raw, {
      minRecallOverall: MIN_RECALL_OVERALL_DEV2,
      minRecallPerLocale: MIN_RECALL_PER_LOCALE_DEV2,
    });
  }, 60_000);
});