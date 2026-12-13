#!/usr/bin/env tsx
/** One-off exporter: hi terms must stay byte-aligned with engine golden paths. */
import fs from "node:fs";
import path from "node:path";
import {
  CONDITION_LABELS,
  COUNT_WORDS,
  EXERCISES,
  ORDINALS,
} from "../src/lib/conversation/exercises";
import { SALUTATIONS, spokenTime } from "../src/lib/conversation/language";

const yes = [
  "haan", "han", "haa", "ha", "haanji", "hanji", "haan ji", "ha ji", "ji", "jee", "ji haan", "hau", "hya", "hyan",
  "theek", "thik", "theek hai", "thik hai", "thik ache", "theek aa", "chalo", "chaliye", "chalo ji", "ok", "okay",
  "okk", "yes", "yeah", "yep", "sure", "bilkul", "zaroor", "jaroor", "accha", "achha", "acha", "karte hain",
  "kar lete hain", "kar lenge", "karenge", "shuru", "ready", "sahi", "badhiya", "haanji haanji",
  "हाँ", "हा", "हान", "हाँजी", "हाँ जी", "जी", "जी हाँ", "हौ", "ठीक", "ठीक है", "चलो", "चलिए", "ओके", "ओक",
  "बिल्कुल", "बिलकुल", "ज़रूर", "जरूर", "अच्छा", "करेंगे", "करते हैं", "कर लेंगे", "शुरू", "सही", "बढ़िया",
];

const exercises: Record<string, { display: string; spoken: string; instruction: { display: string; spoken: string } }> =
  {};
for (const [id, ex] of Object.entries(EXERCISES)) {
  exercises[id] = {
    display: ex.name.roman,
    spoken: ex.name.deva,
    instruction: { display: ex.instruction.roman, spoken: ex.instruction.deva },
  };
}

const bodyParts: Record<string, { display: string; spoken: string }> = {};
for (const [cond, row] of Object.entries(CONDITION_LABELS)) {
  bodyParts[cond] = { display: row.bodyPart.roman, spoken: row.bodyPart.deva };
}

const salutations: Record<string, { display: string; spoken: string }> = {};
for (const s of SALUTATIONS) {
  salutations[s.roman] = { display: s.roman, spoken: s.deva };
}

const tm730 = spokenTime("07:30");
const tm1200 = spokenTime("12:00");

const terms = {
  greeting: { display: "Namaste", spoken: "नमस्ते" },
  praise: { display: "Bahut badhiya", spoken: "बहुत बढ़िया" },
  salutations,
  bodyParts,
  exercises,
  ordinals: ORDINALS.map((o) => ({ display: o.roman, spoken: o.deva })),
  countWords: COUNT_WORDS.map((w) => ({ display: w.roman, spoken: w.deva })),
  time: {
    tomorrowMorning: { display: `kal subah ${tm730.roman}`, spoken: `कल सुबह ${tm730.deva}` },
    tomorrow: { display: `kal ${tm1200.roman}`, spoken: `कल ${tm1200.deva}` },
    tomorrowConfirmSuffix: { display: `${tm730.roman} phir call karoon?`, spoken: `${tm730.deva} फिर कॉल करूँ?` },
    tomorrowYesClause: { display: `${tm730.roman} baat karte hain.`, spoken: `${tm730.deva} बात करते हैं।` },
    spoken: spokenTime,
  },
  intents: {
    yes,
    noStrong: [
      "nahi", "nahin", "nai", "nahi ji", "ji nahi", "no", "nope", "mat", "nako", "mana", "rehne do", "nahi karna",
      "नहीं", "नही", "नहि", "मत", "जी नहीं", "रहने दो", "नहीं करना",
    ],
    noWeak: ["na", "naa", "ना"],
    later: [
      "abhi nahi", "abhi nahin", "abhi nai", "abhi mat", "baad mein", "baad me", "baad main", "bad mein", "bad me",
      "thodi der", "thodi der baad", "phir kabhi", "later", "kal", "abhi time nahi", "time nahi", "busy", "vyast",
      "abhi nahi ji", "अभी नहीं", "अभी नही", "बाद में", "बाद मे", "थोड़ी देर", "फिर कभी", "व्यस्त", "समय नहीं", "कल",
    ],
    painLow: [
      "kam", "kum", "halka", "halki", "low", "less", "very little", "no pain", "none", "nahi", "nahin", "bilkul nahi",
      "koi dard nahi", "dard nahi", "na ke barabar", "bahut kam", "thoda kam", "zyada nahi", "jyada nahi", "bahut nahi",
      "theek hai", "thik hai", "theek", "कम", "हल्का", "हल्की", "नहीं", "बिल्कुल नहीं", "कोई दर्द नहीं", "दर्द नहीं",
      "बहुत कम", "थोड़ा कम", "ज़्यादा नहीं", "ज्यादा नहीं", "ठीक है",
    ],
    painMedium: ["thoda", "thora", "thodi", "thori", "thoda sa", "medium", "kuch", "kuchh", "moderate", "some", "little", "beech", "थोड़ा", "थोड़ी", "थोडा", "कुछ", "बीच"],
    painHigh: [
      "bahut", "bahot", "bohot", "bahut zyada", "zyada", "jyada", "tez", "kaafi", "kafi", "high", "severe", "a lot",
      "much", "dukhta", "dukhta hai", "tees", "बहुत", "ज़्यादा", "ज्यादा", "तेज़", "तेज", "काफी", "काफ़ी", "दुखता", "टीस",
    ],
    feedbackDiscomfort: [
      "theek nahi", "thik nahi", "theek nahin", "accha nahi", "acha nahi", "achha nahi", "nahi laga", "mushkil",
      "takleef", "taklif", "problem", "dikkat", "bura", "pareshani", "not ok", "not okay", "not good", "kamzori",
      "ठीक नहीं", "अच्छा नहीं", "मुश्किल", "तकलीफ", "दिक्कत", "परेशानी", "कमज़ोरी", "कमजोरी",
    ],
    feedbackStop: ["bas", "ruko", "rukiye", "band karo", "stop", "aur nahi", "nahi karna", "rehne do", "बस", "रुको", "रुकिए", "बंद करो", "और नहीं", "नहीं करना", "रहने दो"],
    feedbackFine: [
      "koi dard nahi", "dard nahi", "no pain", "nahi", "nahin", "nai", "no", "bilkul nahi", "kuch nahi",
      "कोई दर्द नहीं", "दर्द नहीं", "नहीं", "बिल्कुल नहीं", "कुछ नहीं", "accha laga", "acha laga", "achha laga", "badhiya", "mast", "sahi", "good", "fine", "अच्छा लगा", "बढ़िया",
    ],
    painWords: ["dard", "pain", "takleef", "taklif", "दर्द", "तकलीफ"],
    mildQualifiers: ["thoda", "thodi", "thora", "halka", "halki", "kam", "थोड़ा", "थोड़ी", "हल्का", "हल्की", "कम"],
  },
};

const out = path.join(process.cwd(), "content/hi/terms.json");
delete (terms as { time?: { spoken?: unknown } }).time!.spoken;
fs.writeFileSync(out, `${JSON.stringify(terms, null, 2)}\n`);
console.log("wrote", out);