import { isEnglishUi, type UiLocale } from "@/lib/i18n";

/** Latin elder utterance (engine/seed store) → script shown on call-locale UI. */
const HI_ELDER_ALT: Record<string, string> = {
  "haan ji": "हाँ जी",
  haan: "हाँ",
  kam: "कम",
  thoda: "थोड़ा",
  "thoda sa": "थोड़ा सा",
  bahut: "बहुत",
  "theek hai": "ठीक है",
  theek: "ठीक",
  "theek lag raha": "ठीक लग रहा",
  "accha laga": "अच्छा लगा",
  "haan theek laga": "हाँ, ठीक लगा",
  "kam dard hai": "कम दर्द है",
  "thoda dard hai": "थोड़ा दर्द है",
  "chakkar sa aa raha hai": "चक्कर सा आ रहा है",
  "seene mein dard": "सीने में दर्द हो रहा है",
  "baad mein karenge": "बाद में करेंगे",
  "ha chalo": "हाँ चलो",
};

const PA_ELDER_ALT: Record<string, string> = {
  "haan ji": "ਹਾਂ ਜੀ",
  haan: "ਹਾਂ",
  kam: "ਕਮ",
  thoda: "ਥੋੜਾ",
  bahut: "ਬਹੁਤ",
};

function normalizeKey(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Devanagari/Gurmukhi line for seeded elder speech; falls back to Latin. */
export function elderSpokenAlt(callLocale: string | undefined, latin: string): string | undefined {
  const key = normalizeKey(latin);
  if (callLocale === "pa") return PA_ELDER_ALT[key];
  if (callLocale === "hi" || !callLocale || callLocale === "hi-Latn") return HI_ELDER_ALT[key];
  return undefined;
}

export function displayElderQuote(ui: UiLocale, callLocale: string | undefined, latin: string): string {
  const alt = elderSpokenAlt(callLocale ?? "hi", latin);
  if (!isEnglishUi(ui) && ui !== "hi-Latn" && alt) return alt;
  return latin;
}