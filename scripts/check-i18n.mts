#!/usr/bin/env tsx
/**
 * UI catalog parity for 14 locales + guard against new inline pick() in chrome paths.
 */
import fs from "node:fs";
import path from "node:path";
import { LOCALES } from "../src/lib/content/locales";
import enMaster from "../src/lib/i18n/messages/en-IN.json" with { type: "json" };

const ROOT = path.resolve(import.meta.dirname, "..");
const MESSAGES = path.join(ROOT, "src/lib/i18n/messages");

const keys = Object.keys(enMaster).sort();
let failed = false;

for (const locale of LOCALES) {
  const file = path.join(MESSAGES, `${locale}.json`);
  if (!fs.existsSync(file)) {
    console.error(`missing catalog: ${locale}.json`);
    failed = true;
    continue;
  }
  const data = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, string>;
  const fileKeys = Object.keys(data).sort();
  const missing = keys.filter((k) => !(k in data));
  const extra = fileKeys.filter((k) => !keys.includes(k as (typeof keys)[number]));
  if (missing.length) {
    console.error(`${locale}: missing ${missing.length} keys`, missing.slice(0, 5));
    failed = true;
  }
  if (extra.length) {
    console.error(`${locale}: ${extra.length} unknown keys`, extra.slice(0, 5));
    failed = true;
  }
  for (const k of keys) {
    const v = data[k];
    if (typeof v !== "string" || v.trim().length === 0) {
      console.error(`${locale}: empty value for ${k}`);
      failed = true;
    }
  }
}

const pickAllowlist = new Set([
  path.join(ROOT, "src/components/i18n-provider.tsx"),
]);

const chromePickPaths = [
  path.join(ROOT, "src/components/elder-chrome.tsx"),
  path.join(ROOT, "src/components/family-chrome.tsx"),
  path.join(ROOT, "src/components/language-switcher.tsx"),
  path.join(ROOT, "src/components/sandbox-banner.tsx"),
];

for (const file of chromePickPaths) {
  if (!fs.existsSync(file)) continue;
  const text = fs.readFileSync(file, "utf8");
  if (/\bpick\s*\(/.test(text) && !pickAllowlist.has(file)) {
    console.error(`inline pick() in chrome file (use catalog keys): ${path.relative(ROOT, file)}`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(`i18n ok: ${LOCALES.length} catalogs × ${keys.length} keys`);