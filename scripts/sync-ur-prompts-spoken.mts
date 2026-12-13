#!/usr/bin/env tsx
/** Replace Hindi Devanagari spoken lines in ur prompts with Urdu script. */
import fs from "node:fs";
import { devanagariLetters } from "../src/lib/content/script-purity";

const hi = JSON.parse(fs.readFileSync("content/hi/prompts.json", "utf8")) as Record<string, { spoken: string }>;
const ur = JSON.parse(fs.readFileSync("content/ur/prompts.json", "utf8")) as Record<string, { display: string; spoken: string }>;

const UR: Record<string, string> = {
  "disclosure.short":
    "میں سہارا ہوں — کمپیوٹر آواز، ڈاکٹر نہیں۔ بات لکھی جاتی ہے؛ آواز محفوظ نہیں ہوتی۔",
  "consent.ledger.intro":
    "{familyDeva} نے یہ سیٹ اپ کیا۔ میں روز مشق کی رہنمائی کروں گی، خاندان کو چھوٹا اپڈیٹ بھیجوں گی، اور ضروری سیفٹی الرٹ۔ 'مت بتانا' بولنے پر صرف روزانہ اپڈیٹ بند؛ سیفٹی الرٹ رہتی ہے۔ ہاں کے لیے 1، نہیں کے لیے 2۔",
  "question.consent.ledger": "کیا میں آپ کی مدد کر سکتی ہوں؟ ہاں کے لیے 1، نہیں کے لیے 2۔",
  "question.consent.ledger.short": "ہاں کے لیے 1، نہیں کے لیے 2۔",
  "response.consent.ledger.yes": "شکریہ۔ اب آج کی مشق شروع کرتے ہیں۔",
  "response.consent.ledger.no": "ٹھیک ہے۔ آج یہیں رکتے ہیں۔ خاندان کو بتا دیں گے — ابھی رضامندی نہیں ملی۔",
  "response.consent.privacy": "سمجھ گئی — روزانہ اپڈیٹ بند۔ ضروری سیفٹی الرٹ پھر بھی جائیں گی۔",
  "response.consent.revoked": "ٹھیک ہے۔ اب آگے سے سہارا کال نہیں کرے گی۔ خاندان کو بتا دیں گے۔",
  "question.consent.short": "آج کی دس منٹ کی مشق کریں؟",
  "response.gate_skip_rest": "آج مشق نہیں۔ آرام کریں، {salDeva}۔ میں خاندان کو بتا دوں گی۔ السلام علیکم۔",
  "response.slower_next": "ٹھیک ہے، اگلی مشق اور آہستہ کریں گے۔",
  "transition.next": "بہت اچھا۔ اب اگلی مشق۔",
};

for (const [id, spoken] of Object.entries(UR)) {
  if (ur[id]) {
    ur[id].spoken = spoken;
  }
}

for (const [id, entry] of Object.entries(ur)) {
  if (devanagariLetters(entry.spoken) || entry.spoken === hi[id]?.spoken) {
    if (!UR[id]) {
      console.warn("still hindi:", id);
    }
  }
}

fs.writeFileSync("content/ur/prompts.json", `${JSON.stringify(ur, null, 2)}\n`);
console.log("ur prompts spoken sync done");