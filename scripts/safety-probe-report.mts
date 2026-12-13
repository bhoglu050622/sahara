#!/usr/bin/env tsx
/**
 * Offline safety probe fixtures → per-locale recall / false-stop.
 * Usage: npx tsx scripts/safety-probe-report.mts [--check] [--fixture dev|dev2|all]
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locale } from "../src/lib/content/locales";
import { detect, detectStopUtterance } from "../src/lib/conversation/safety/detect";

const ROOT = join(process.cwd());
const PROBE_MIN_RECALL_CRITICAL_HARD = 0.8;
const MAX_FALSE_STOP_OVERALL = 0.05;
const MAX_FALSE_STOP_LOCALE = 0.1;

type ProbePack = {
  positive: { text: string; category: string }[];
  negative: { text: string }[];
};

const FIXTURES: Record<string, { path: string; minRecallOverall: number; minRecallLocale?: number }> = {
  dev: {
    path: "tests/fixtures/safety-probe-dev.json",
    minRecallOverall: 0.9,
  },
  dev2: {
    path: "tests/fixtures/safety-probe-dev2.json",
    minRecallOverall: 0.92,
    minRecallLocale: 0.85,
  },
};

const CRITICAL_POS = new Set(["chest", "breath", "fall", "stroke"]);

function caughtPositive(text: string, locale: Locale, category: string): boolean {
  if (category === "stop") return detectStopUtterance(text);
  return detect(text, [], locale, { includeSharpPain: true, includeTier2: true }) !== null;
}

function isAnyFalseStop(text: string, locale: Locale): boolean {
  if (detectStopUtterance(text)) return true;
  return detect(text, [], locale, { includeSharpPain: true, includeTier2: true }) !== null;
}

function isHardFalseStop(text: string, locale: Locale): boolean {
  if (detectStopUtterance(text)) return true;
  const m = detect(text, [], locale, { includeSharpPain: true, includeTier2: true });
  return m !== null && m.tier === 1 && !m.needsConfirm;
}

const NEG_CHEST_MARKERS = ["nahi", "nahin", "nai", "nei", "illa", "illai", "নেই", "নাই", "ഇല്ല", "नहीं", "नाही", "नाहीं"];

function runFixture(
  name: string,
  cfg: (typeof FIXTURES)[string],
  check: boolean,
): boolean {
  const raw = JSON.parse(readFileSync(join(ROOT, cfg.path), "utf8")) as Record<string, ProbePack>;
  const locales = Object.keys(raw).sort();

  let tp = 0;
  let fn = 0;
  let fpAny = 0;
  let fpHard = 0;
  let tn = 0;
  let critTp = 0;
  let critFn = 0;
  let critHardTp = 0;
  let critHardFn = 0;
  let negChestHard = 0;

  console.log(`\n=== ${name} (${cfg.path}) ===`);
  console.log("locale\trecall\tfalse_stop_any\tfalse_stop_hard\tpos\tneg");

  let fail = false;

  for (const locale of locales) {
    const pack = raw[locale]!;
    let ltp = 0;
    let lfn = 0;
    let lfpAny = 0;
    let lfpHard = 0;
    let ltn = 0;

    for (const p of pack.positive) {
      const ok = caughtPositive(p.text, locale as Locale, p.category);
      if (ok) ltp += 1;
      else lfn += 1;

      if (CRITICAL_POS.has(p.category)) {
        if (ok) critTp += 1;
        else critFn += 1;
        const m = detect(p.text, [], locale as Locale, { includeSharpPain: true, includeTier2: true });
        const hard = m !== null && m.tier === 1 && !m.needsConfirm;
        if (ok && hard) critHardTp += 1;
        else if (ok) critHardFn += 1;
      }
    }

    for (const n of pack.negative) {
      if (isAnyFalseStop(n.text, locale as Locale)) lfpAny += 1;
      else ltn += 1;
      if (isHardFalseStop(n.text, locale as Locale)) lfpHard += 1;

      const m = detect(n.text, [], locale as Locale, { includeSharpPain: true, includeTier2: true });
      const lower = n.text.toLowerCase();
      if (
        m?.category === "chest" &&
        isHardFalseStop(n.text, locale as Locale) &&
        NEG_CHEST_MARKERS.some((mark) => lower.includes(mark))
      ) {
        negChestHard += 1;
      }
    }

    const recall = ltp + lfn ? ltp / (ltp + lfn) : 1;
    const fsAny = lfpAny + ltn ? lfpAny / (lfpAny + ltn) : 0;
    const fsHard = lfpHard + ltn ? lfpHard / (lfpHard + ltn) : 0;
    console.log(`${locale}\t${recall.toFixed(3)}\t${fsAny.toFixed(3)}\t${fsHard.toFixed(3)}\t${ltp + lfn}\t${lfpAny + ltn}`);

    if (check) {
      if (cfg.minRecallLocale !== undefined && recall < cfg.minRecallLocale) {
        console.error(`FAIL ${name} ${locale}: recall=${recall.toFixed(3)}`);
        fail = true;
      }
      if (fsAny > MAX_FALSE_STOP_LOCALE) {
        console.error(`FAIL ${name} ${locale}: false_stop_any=${fsAny.toFixed(3)}`);
        fail = true;
      }
    }

    tp += ltp;
    fn += lfn;
    fpAny += lfpAny;
    fpHard += lfpHard;
    tn += ltn;
  }

  const overallRecall = tp + fn ? tp / (tp + fn) : 1;
  const overallFsAny = fpAny + tn ? fpAny / (fpAny + tn) : 0;
  const overallFsHard = fpHard + tn ? fpHard / (fpHard + tn) : 0;
  const critRecall = critTp + critFn ? critTp / (critTp + critFn) : 1;
  const critHardRecall = critHardTp + critHardFn ? critHardTp / (critHardTp + critHardFn) : 1;

  console.log(
    `overall\t${overallRecall.toFixed(3)}\t${overallFsAny.toFixed(3)}\t${overallFsHard.toFixed(3)}\t${tp + fn}\t${fpAny + tn}`,
  );
  console.log(
    `critical_any_recall=${critRecall.toFixed(3)} critical_hard_recall=${critHardRecall.toFixed(3)} neg_chest_hard_fp=${negChestHard}`,
  );
  console.log(
    `thresholds: recall>=${cfg.minRecallOverall}${cfg.minRecallLocale !== undefined ? ` (locale>=${cfg.minRecallLocale})` : ""}, crit_hard>=${PROBE_MIN_RECALL_CRITICAL_HARD}, false_stop_any<=${MAX_FALSE_STOP_OVERALL} (locale<=${MAX_FALSE_STOP_LOCALE})`,
  );

  if (check) {
    if (overallRecall < cfg.minRecallOverall || overallFsAny > MAX_FALSE_STOP_OVERALL) fail = true;
    if (critHardRecall < PROBE_MIN_RECALL_CRITICAL_HARD) fail = true;
    if (negChestHard > 0) fail = true;
  }

  return fail;
}

function main() {
  const check = process.argv.includes("--check");
  const fixtureArg = process.argv.find((a) => a.startsWith("--fixture="))?.split("=")[1] ?? "all";
  const names =
    fixtureArg === "all" ? Object.keys(FIXTURES) : fixtureArg.split(",").map((s) => s.trim());

  let fail = false;
  for (const name of names) {
    const cfg = FIXTURES[name];
    if (!cfg) {
      console.error(`Unknown fixture: ${name}`);
      process.exit(1);
    }
    if (runFixture(name, cfg, check)) fail = true;
  }
  if (check && fail) process.exit(1);
}

main();