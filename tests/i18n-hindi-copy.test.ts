import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { MESSAGE_CATALOGS, type UiLocale } from "@/lib/i18n";
import { hi } from "@/lib/i18n/messages/hi";

const DEVANAGARI = /[\u0900-\u097F]/;

/** Keys allowed to repeat Hindi Devanagari in every locale (brand + language picker). */
const ALLOW_IDENTICAL = new Set<string>([
  "common.brandHi",
  "lang.hindi",
  "lang.english",
  "lang.menuAria",
  "lang.choose",
  "lang.allLanguages",
  "lang.comingSoon",
  "lang.regionalHeading",
]);

function isLangNameKey(key: string): boolean {
  return key.startsWith("lang.") && key !== "lang.menuAria";
}

function hindiCopyKeys(locale: UiLocale): string[] {
  const table = MESSAGE_CATALOGS[locale];
  const violations: string[] = [];
  for (const key of Object.keys(table)) {
    if (ALLOW_IDENTICAL.has(key) || isLangNameKey(key)) continue;
    const hiVal = hi[key as keyof typeof hi];
    const val = table[key as keyof typeof table];
    if (!hiVal || val !== hiVal || !DEVANAGARI.test(hiVal)) continue;
    violations.push(key);
  }
  return violations.sort();
}

const STRICT_LOCALES: UiLocale[] = ["en-IN", "hi-Latn", "pa"];

const baseline = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "tests/i18n-hindi-copy-baseline.json"), "utf8"),
) as Record<string, number>;

describe("i18n · no verbatim Hindi in non-Devanagari UI catalogs", () => {
  for (const locale of STRICT_LOCALES) {
    it(`${locale} has no values identical to Hindi when Hindi contains Devanagari`, () => {
      const violations = hindiCopyKeys(locale);
      expect(violations, violations.join(", ")).toEqual([]);
    });
  }

  for (const [locale, maxCount] of Object.entries(baseline)) {
    it(`${locale} Hindi-copy count does not increase (baseline ${maxCount})`, () => {
      const count = hindiCopyKeys(locale as UiLocale).length;
      expect(count).toBeLessThanOrEqual(maxCount);
    });
  }
});