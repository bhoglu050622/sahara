import type { PainLevel, RedFlag, RedFlagCategory } from "@/lib/types";

/**
 * Lowercases, unifies Devanagari spelling variants (nukta forms, chandrabindu vs
 * anusvara) and strips punctuation so that "हाँ!", "हां" and "Haan." all compare equal.
 */
export function normalize(input: string): string {
  return input
    .normalize("NFC")
    .toLowerCase()
    .replace(/\u095C/g, "\u0921\u093C")
    .replace(/\u095D/g, "\u0922\u093C")
    .replace(/\u095B/g, "\u091C\u093C")
    .replace(/\u0958/g, "\u0915\u093C")
    .replace(/\u095E/g, "\u092B\u093C")
    .replace(/\u0901/g, "\u0902")
    .replace(/\u093C/g, "")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compile(phrases: string[]): string[] {
  return Array.from(new Set(phrases.map(normalize))).filter(Boolean);
}

/** Whole-word / whole-phrase containment, so "na" does not match inside "naam". */
export function hasPhrase(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

/** Prefix match on word starts, for inflected stems like "gir" (gira, giri, gir gaya). */
function hasStem(text: string, stem: string): boolean {
  return ` ${text}`.includes(` ${stem}`);
}

function firstMatch(text: string, phrases: string[]): string | null {
  for (const p of phrases) if (hasPhrase(text, p)) return p;
  return null;
}

const YES = compile([
  "haan", "han", "haa", "ha", "haanji", "hanji", "haan ji", "ha ji", "ji", "jee", "ji haan", "hau", "hya", "hyan",
  "theek", "thik", "theek hai", "thik hai", "thik ache", "theek aa", "chalo", "chaliye", "chalo ji", "ok", "okay",
  "okk", "yes", "yeah", "yep", "sure", "bilkul", "zaroor", "jaroor", "accha", "achha", "acha", "karte hain",
  "kar lete hain", "kar lenge", "karenge", "shuru", "ready", "sahi", "badhiya", "haanji haanji",
  "हाँ", "हा", "हान", "हाँजी", "हाँ जी", "जी", "जी हाँ", "हौ", "ठीक", "ठीक है", "चलो", "चलिए", "ओके", "ओक",
  "बिल्कुल", "बिलकुल", "ज़रूर", "जरूर", "अच्छा", "करेंगे", "करते हैं", "कर लेंगे", "शुरू", "सही", "बढ़िया",
]);

const NO_STRONG = compile([
  "nahi", "nahin", "nai", "nahi ji", "ji nahi", "no", "nope", "mat", "nako", "mana", "rehne do", "nahi karna",
  "नहीं", "नही", "नहि", "मत", "जी नहीं", "रहने दो", "नहीं करना",
]);

const NO_WEAK = compile(["na", "naa", "ना"]);

const LATER = compile([
  "abhi nahi", "abhi nahin", "abhi nai", "abhi mat", "baad mein", "baad me", "baad main", "bad mein", "bad me",
  "thodi der", "thodi der baad", "phir kabhi", "later", "kal", "abhi time nahi", "time nahi", "busy", "vyast",
  "abhi nahi ji", "अभी नहीं", "अभी नही", "बाद में", "बाद मे", "थोड़ी देर", "फिर कभी", "व्यस्त", "समय नहीं", "कल",
]);

export type YesNo = "yes" | "no" | "later";

/** Classifies a reply to a yes/no question. "Later" beats "no" beats "yes". */
export function matchYesNo(raw: string): YesNo | null {
  const text = normalize(raw);
  if (!text) return null;
  if (firstMatch(text, LATER)) return "later";
  const yes = firstMatch(text, YES);
  if (firstMatch(text, NO_STRONG)) return "no";
  // "chalo na" is an eager yes; a bare "na" is a no.
  if (firstMatch(text, NO_WEAK)) return yes ? "yes" : "no";
  return yes ? "yes" : null;
}

const PAIN_LOW = compile([
  "kam", "kum", "halka", "halki", "low", "less", "very little", "no pain", "none", "nahi", "nahin", "bilkul nahi",
  "koi dard nahi", "dard nahi", "na ke barabar", "bahut kam", "thoda kam", "zyada nahi", "jyada nahi", "bahut nahi",
  "theek hai", "thik hai", "theek",
  "कम", "हल्का", "हल्की", "नहीं", "बिल्कुल नहीं", "कोई दर्द नहीं", "दर्द नहीं", "बहुत कम", "थोड़ा कम", "ज़्यादा नहीं",
  "ज्यादा नहीं", "ठीक है",
]);
const PAIN_LOW_EXPLICIT = compile([
  "kam", "kum", "halka", "halki", "low", "less", "bilkul nahi", "koi dard nahi", "dard nahi", "na ke barabar",
  "zyada nahi", "jyada nahi", "bahut nahi", "कम", "हल्का", "हल्की", "बिल्कुल नहीं", "कोई दर्द नहीं", "दर्द नहीं",
  "ज़्यादा नहीं", "ज्यादा नहीं",
]);
const PAIN_MEDIUM = compile([
  "thoda", "thora", "thodi", "thori", "thoda sa", "medium", "kuch", "kuchh", "moderate", "some", "little", "beech",
  "थोड़ा", "थोड़ी", "थोडा", "कुछ", "बीच",
]);
const PAIN_HIGH = compile([
  "bahut", "bahot", "bohot", "bahut zyada", "zyada", "jyada", "tez", "kaafi", "kafi", "high", "severe", "a lot",
  "much", "dukhta", "dukhta hai", "tees",
  "बहुत", "ज़्यादा", "ज्यादा", "तेज़", "तेज", "काफी", "काफ़ी", "दुखता", "टीस",
]);

/** Maps "kam / thoda / bahut" (and many variants) to a pain level. */
export function matchPain(raw: string): PainLevel | null {
  const text = normalize(raw);
  if (!text) return null;
  if (firstMatch(text, PAIN_LOW_EXPLICIT)) return "low";
  if (firstMatch(text, PAIN_HIGH)) return "high";
  if (firstMatch(text, PAIN_MEDIUM)) return "medium";
  if (firstMatch(text, PAIN_LOW)) return "low";
  return null;
}

interface FlagRule {
  category: RedFlagCategory;
  phrases?: string[];
  stems?: string[];
}

const CRITICAL_RULES: FlagRule[] = [
  {
    category: "chest",
    phrases: compile([
      "seene mein dard", "seene me dard", "sine mein dard", "seena", "seene", "chhati", "chhaati", "chati",
      "chest", "chest pain", "dil mein dard", "heart", "सीने", "सीना", "छाती", "दिल में दर्द",
    ]),
  },
  {
    category: "breath",
    phrases: compile([
      "saans phool", "saans phul", "saans fool", "saas phool", "sans phool", "saans nahi", "saans nahi aa",
      "saans lene mein", "saans ki takleef", "saans ruk", "saans chadh", "saans fool rahi", "breathless",
      "breathlessness", "breathing problem", "can't breathe", "cant breathe", "हांफ", "साँस फूल", "सांस फूल",
      "साँस नहीं", "सांस नहीं", "साँस लेने में", "सांस लेने में", "सांस की तकलीफ", "हाँफ",
    ]),
  },
  {
    category: "dizzy",
    phrases: compile([
      "chakkar", "chakar", "chakkar aa", "dizzy", "dizziness", "sir ghoom", "sar ghoom", "ghabrahat", "ghabraahat",
      "behosh", "andhera", "चक्कर", "घबराहट", "बेहोश", "सिर घूम", "अंधेरा",
    ]),
  },
  {
    category: "fall",
    phrases: compile(["fall", "fell", "slipped", "slip", "गिर", "फिसल"]),
    stems: ["gir", "phisal", "fisal"],
  },
  { category: "bleeding", phrases: compile(["khoon", "bleeding", "blood", "खून"]) },
];

const SHARP_PAIN_RULES: FlagRule[] = [
  {
    category: "sharp_pain",
    phrases: compile([
      "tees", "tees uthi", "teez dard", "tez dard", "sharp", "sharp pain", "chubh", "dukhta hai", "dukhta",
      "dukh raha", "bahut dard", "bahut zyada dard", "asahniya", "sahan nahi", "bardasht nahi",
      "टीस", "दुखता", "दुख रहा", "तेज़ दर्द", "तेज दर्द", "बहुत दर्द", "चुभ", "बर्दाश्त नहीं",
    ]),
  },
];

function runRules(text: string, rules: FlagRule[], quote: string): RedFlag | null {
  for (const rule of rules) {
    const phrase = rule.phrases ? firstMatch(text, rule.phrases) : null;
    if (phrase) return { category: rule.category, term: phrase, quote };
    for (const stem of rule.stems ?? []) {
      if (hasStem(text, stem)) return { category: rule.category, term: stem, quote };
    }
  }
  return null;
}

/**
 * Safety-first red-flag detection. Critical symptoms (chest pain, breathlessness,
 * dizziness, a fall, bleeding) stop the session in every phase, even when negated
 * ("chakkar nahi") — Sahara is a coach and errs towards telling the family.
 * Sharp exercise pain ("tees", "dukhta hai") only counts while exercising; during the
 * opening pain check it simply means pain is high.
 */
export function detectRedFlag(raw: string, opts: { includeSharpPain: boolean }): RedFlag | null {
  const text = normalize(raw);
  if (!text) return null;
  return runRules(text, CRITICAL_RULES, raw) ?? (opts.includeSharpPain ? runRules(text, SHARP_PAIN_RULES, raw) : null);
}

export type Feedback = "fine" | "mild" | "pain_unspecified" | "discomfort" | "stop";

const DISCOMFORT = compile([
  "theek nahi", "thik nahi", "theek nahin", "accha nahi", "acha nahi", "achha nahi", "nahi laga", "mushkil",
  "takleef", "taklif", "problem", "dikkat", "bura", "pareshani", "not ok", "not okay", "not good", "kamzori",
  "ठीक नहीं", "अच्छा नहीं", "मुश्किल", "तकलीफ", "दिक्कत", "परेशानी", "कमज़ोरी", "कमजोरी",
]);
const STOP = compile([
  "bas", "ruko", "rukiye", "band karo", "stop", "aur nahi", "nahi karna", "rehne do",
  "बस", "रुको", "रुकिए", "बंद करो", "और नहीं", "नहीं करना", "रहने दो",
]);
const MILD_QUALIFIERS = compile(["thoda", "thodi", "thora", "halka", "halki", "kam", "थोड़ा", "थोड़ी", "हल्का", "हल्की", "कम"]);
const PAIN_WORDS = compile(["dard", "pain", "takleef", "taklif", "दर्द", "तकलीफ"]);
const NO_PAIN = compile([
  "koi dard nahi", "dard nahi", "no pain", "nahi", "nahin", "nai", "no", "bilkul nahi", "kuch nahi",
  "कोई दर्द नहीं", "दर्द नहीं", "नहीं", "बिल्कुल नहीं", "कुछ नहीं",
]);
const FINE_EXTRA = compile(["accha laga", "acha laga", "achha laga", "badhiya", "mast", "sahi", "good", "fine", "अच्छा लगा", "बढ़िया"]);

/** Classifies the answer to "Theek laga? Koi dard?" (red flags are checked separately, first). */
export function matchFeedback(raw: string): Feedback | null {
  const text = normalize(raw);
  if (!text) return null;
  const mentionsPain = !!firstMatch(text, PAIN_WORDS);
  const mild = !!firstMatch(text, MILD_QUALIFIERS);
  if (firstMatch(text, ["koi dard nahi", "dard nahi", "कोई दर्द नहीं", "दर्द नहीं"].map(normalize))) return "fine";
  if (mentionsPain && mild) return "mild";
  if (firstMatch(text, DISCOMFORT)) return mild ? "mild" : "discomfort";
  if (firstMatch(text, STOP)) return "stop";
  if (mentionsPain) return "pain_unspecified";
  if (firstMatch(text, NO_PAIN) || firstMatch(text, FINE_EXTRA)) return "fine";
  if (matchYesNo(text) === "yes") return "fine";
  return null;
}

/** "Dard thoda hai ya bahut?" — follow-up when pain was mentioned without a severity. */
export function matchPainSeverity(raw: string): "mild" | "severe" | null {
  const level = matchPain(raw);
  if (level === "high") return "severe";
  if (level === "medium" || level === "low") return "mild";
  return null;
}
