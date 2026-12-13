#!/usr/bin/env tsx
/** Replace Hindi-identical or Devanagari spoken lines in regional packs (not mr). */
import fs from "node:fs";
import path from "node:path";
import { PROMPT_PACKS } from "../src/lib/content/packs-data";
import type { Locale } from "../src/lib/content/locales.ts";

const hi = PROMPT_PACKS.hi;
const deva = /[\u0900-\u097F]/;
const locales: Locale[] = ["pa", "bn", "te", "ta", "gu", "kn", "ml", "or", "as", "ur"];

let fixed = 0;
for (const locale of locales) {
  const pack = { ...PROMPT_PACKS[locale] };
  for (const [id, hiEntry] of Object.entries(hi)) {
    const entry = pack[id];
    if (!entry) continue;
    const sameAsHi =
      entry.display === hiEntry.display && entry.spoken === hiEntry.spoken;
    const spokenDeva = deva.test(entry.spoken);
    if (!sameAsHi && !spokenDeva) continue;
    if (locale === "pa" && id === "disclosure.short" && spokenDeva) {
      entry.spoken =
        "ਮੈਂ ਸਹਾਰਾ ਹਾਂ — ਕੰਪਿਊਟਰ ਆਵਾਜ਼, ਡਾਕਟਰ ਨਹੀਂ। ਗੱਲ ਲਿਖੀ ਜਾਂਦੀ ਹੈ; ਆਵਾਜ਼ ਸੇਵ ਨਹੀਂ ਹੁੰਦੀ।";
      entry.display =
        "Main Sahara haan — computer awaaz, doctor nahi. Gall likhi jaandi hai; awaaz save nahi hondi.";
      fixed++;
      continue;
    }
    if (spokenDeva || sameAsHi) {
      console.warn(`[${locale}] needs manual line: ${id}`);
    }
  }
  fs.writeFileSync(
    path.join(process.cwd(), `content/${locale}/prompts.json`),
    `${JSON.stringify(pack, null, 2)}\n`,
  );
}
console.log(`fixed ${fixed} prompt lines; check warnings for remaining Hindi/deva`);