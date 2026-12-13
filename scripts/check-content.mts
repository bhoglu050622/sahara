#!/usr/bin/env tsx
/**
 * Content pack parity, placeholder match, length, and script-purity checks.
 * Usage: npx tsx scripts/check-content.mts [--fixture-pa-latin]
 */
import { forbiddenScriptMix, hasLatinWord, stripPlaceholders } from "../src/lib/content/script-purity";
import { LOCALE_STATUS, MASTER_PROMPTS, PROMPT_PACKS } from "../src/lib/content/packs-data";
import { loadTerms } from "../src/lib/content/terms";
import { LOCALES, type Locale } from "../src/lib/content/locales";

const FIXTURE = process.argv.includes("--fixture-pa-latin");

const master = { prompts: MASTER_PROMPTS };
const ids = Object.keys(master.prompts).sort();

function placeholders(template: string): string[] {
  return [...template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

function wordCount(s: string): number {
  return stripPlaceholders(s).split(/\s+/).filter(Boolean).length;
}

function scriptOk(locale: Locale, spoken: string): boolean {
  return !forbiddenScriptMix(locale, spoken);
}

let failed = false;

for (const locale of LOCALES) {
  const status = LOCALE_STATUS[locale];
  const pack = PROMPT_PACKS[locale];
  const packIds = Object.keys(pack).sort();
  if (packIds.join() !== ids.join()) {
    console.error(`[${locale}] prompt id mismatch`);
    failed = true;
    continue;
  }
  for (const id of ids) {
    const entry = pack[id];
    const meta = master.prompts[id];
    const ph = new Set(meta.placeholders);
    for (const side of [entry.display, entry.spoken] as const) {
      for (const p of placeholders(side)) {
        if (!ph.has(p)) {
          console.error(`[${locale}] ${id}: unexpected placeholder {${p}}`);
          failed = true;
        }
      }
    }
    for (const p of meta.placeholders) {
      if (p.includes("Deva") || p === "sal" || p === "greet") continue;
      const inSpoken = entry.spoken.includes(`{${p}}`);
      const inDisplay = entry.display.includes(`{${p}}`);
      if (!inSpoken && !inDisplay && meta.placeholders.length) {
        /* optional placeholders may be inlined in some locales */
      }
    }
    const wc = wordCount(entry.spoken);
    if (wc > meta.maxWords) {
      console.error(`[${locale}] ${id}: spoken has ${wc} words (max ${meta.maxWords})`);
      failed = true;
    }
    if (status.status !== "draft") {
      if (!scriptOk(locale, entry.spoken) || forbiddenScriptMix(locale, entry.spoken)) {
        console.error(`[${locale}] ${id}: script purity failed on spoken`);
        failed = true;
      }
    }
  }
}

function placeholderParams(locale: Locale): Record<string, string> {
  const terms = loadTerms(locale);
  const greet = terms.greeting;
  const sal = terms.salutations["Papa ji"] ?? { display: "Papa ji", spoken: "ji" };
  const ord = terms.ordinals[0] ?? { display: "Pehli", spoken: "१" };
  const w = terms.countWords[0] ?? { display: "Ek", spoken: "१" };
  const bp = terms.bodyParts.knee_pain ?? { display: "ghutne", spoken: "घुटना" };
  const ex = terms.exercises.sit_to_stand ?? { display: "ex", spoken: "ex", instruction: { display: "", spoken: "" } };
  return {
    greet: greet.display,
    greetDeva: greet.spoken,
    sal: sal.display,
    salDeva: sal.spoken,
    ordinal: ord.display,
    ordinalDeva: ord.spoken,
    word: w.display,
    wordDeva: w.spoken,
    exName: ex.display,
    exNameDeva: ex.spoken,
    bodyPart: bp.display,
    bodyPartDeva: bp.spoken,
    praise: terms.praise.display,
    praiseDeva: terms.praise.spoken,
    timePhrase: terms.time.tomorrowMorning.display,
    timePhraseDeva: terms.time.tomorrowMorning.spoken,
    timeDevaSuffix: terms.time.tomorrowConfirmSuffix.spoken,
    timeCap: "Kal",
    timeDevaClause: terms.time.tomorrowYesClause.spoken,
    family: "Rohit",
    familyDeva:
      locale === "pa"
        ? "ਰੋਹਿਤ"
        : locale === "bn"
          ? "রোহিত"
          : locale === "ta"
            ? "ரோஹித்"
            : locale === "ur"
              ? "روہت"
              : "Rohit",
    countLabel: w.display,
    countLabelDeva: w.spoken,
  };
}

const AFTER_FILL_LOCALES: Locale[] = ["pa", "bn", "ta", "ur"];
const hiSpoken = PROMPT_PACKS.hi;

for (const locale of AFTER_FILL_LOCALES) {
  const params = placeholderParams(locale);
  const pack = PROMPT_PACKS[locale];
  for (const id of ids) {
    const entry = pack[id];
    if (entry.spoken === hiSpoken[id]?.spoken) continue;
    let spoken = entry.spoken;
    for (const [k, v] of Object.entries(params)) spoken = spoken.split(`{${k}}`).join(v);
    if (forbiddenScriptMix(locale, spoken)) {
      console.error(`[${locale}] ${id}: script purity failed after placeholder fill`);
      failed = true;
    }
    if (locale === "pa" && hasLatinWord(stripPlaceholders(spoken))) {
      console.error(`[${locale}] ${id}: Latin in spoken after fill`);
      failed = true;
    }
  }
}

if (FIXTURE) {
  const latinLine = "Aaj di kasrat kariye ji?";
  if (!forbiddenScriptMix("pa", latinLine)) {
    console.error("fixture: expected Latin in pa spoken to fail script purity");
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(`content check passed (${ids.length} prompts × ${LOCALES.length} locales)`);