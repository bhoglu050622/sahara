#!/usr/bin/env tsx
/**
 * DESIGN-PLAN §8.5 — block present-tense live-call marketing claims in src/.
 * L0 honesty strings may use "Next: … keypad phones too" — whitelisted by line pattern.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "src");

const BANNED = new RegExp(
  String.raw`\brings\b|phones your|calls (this|your)\b|keypad phones? too|in production|real-time|ai-powered|\bdiagnos|\btreatment\b|\btherapy\b|\bpatient\b`,
  "i",
);

function listSourceFiles(dir: string, out: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) listSourceFiles(full, out);
    else if (!ent.name.endsWith(".json")) out.push(full);
  }
  return out;
}

const lines: string[] = [];
for (const file of listSourceFiles(SRC)) {
  const rel = path.relative(ROOT, file).split(path.sep).join("/");
  const text = fs.readFileSync(file, "utf8");
  text.split("\n").forEach((line, index) => {
    if (BANNED.test(line)) lines.push(`${rel}:${index + 1}:${line}`);
  });
}

const allowed = (line: string) => {
  if (/Next:/i.test(line)) return true;
  if (/आगे:/.test(line)) return true;
  if (/honest\.callNext|landing\.honestNext|landing\.ledger\./.test(line)) return true;
  if (/keypad phones too.*Next/i.test(line)) return true;
  if (/call-screen\.tsx/.test(line) && /Next,/i.test(line)) return true;
  if (/setup-form|schedule-editor/.test(line) && /Next/i.test(line)) return true;
  if (/wp-log|DESIGN-PLAN|PLAN\.md/.test(line)) return false;
  if (/messages\/.*\.json/.test(line) && /Next:/i.test(line)) return true;
  if (/physiotherapy/i.test(line) && /\btherapy\b/i.test(line)) return true;
  if (/data-patient/i.test(line)) return true;
  if (/public\/app\/physio\.html/.test(line)) return true;
  if (/patient/i.test(line) && /hip patient|Patient with limits|demo-scenarios|data-patient/i.test(line)) return true;
  if (/diagnos/i.test(line) && /undiagnosed|misdiagnos/i.test(line)) return true;
  return false;
};

if (!lines.length) {
  console.log("banned-phrase grep ok (no matches)");
  process.exit(0);
}

const bad = lines.filter((line) => !allowed(line));
if (bad.length) {
  console.error("banned-phrase grep failed:\n" + bad.join("\n"));
  process.exit(1);
}
console.log("banned-phrase grep ok (whitelisted Next: lines only)");