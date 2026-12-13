import { ttsToSarvam, type SarvamLangCode } from "./languages";

/** Script-based language detection for TTS routing (Sarvam Bulbul locales). */
export type TtsLocale = "en-IN" | "hi" | "pa" | "ta" | "te" | "kn" | "mr" | "bn" | "gu" | "ml" | "or" | "ur" | "as";

export const TTS_LOCALES: readonly TtsLocale[] = ["en-IN", "hi", "pa", "ta", "te", "kn", "mr", "bn", "gu", "ml", "or", "ur", "as"];

const SCRIPTS: [RegExp, TtsLocale][] = [
  [/[\u0A00-\u0A7F]/, "pa"],
  [/[\u0B80-\u0BFF]/, "ta"],
  [/[\u0C00-\u0C7F]/, "te"],
  [/[\u0C80-\u0CFF]/, "kn"],
  [/[\u0D00-\u0D7F]/, "ml"],
  [/[\u0B00-\u0B7F]/, "or"],
  [/[\u0A80-\u0AFF]/, "gu"],
  [/[\u0600-\u06FF]/, "ur"],
];

const MARATHI_HINT = /(आहे|आहात|नाही|करूया|तुम्ही|आपण|झाले|थांबा)/;
const ASSAMESE_HINT = /[ৰৱ]/;
const HINGLISH_HINT = /\b(aap|aaj|haan|nahi|nahin|bahut|thoda|dheere|karenge|kijiye|chaliye|shabaash|theek|hai|hain|kaise|jaiye|lijiye|abhi)\b/i;

/** Normalise a hint like "ta-IN", "hi_IN", "Tamil" to a TtsLocale. */
export function normalizeLocale(hint?: string | null): TtsLocale | null {
  if (!hint) return null;
  const h = hint.trim().toLowerCase().replace("_", "-");
  if (h === "en" || h.startsWith("en-")) return "en-IN";
  if (h === "od" || h.startsWith("od-")) return "or";
  const base = h.split("-")[0];
  const byName: Record<string, TtsLocale> = {
    english: "en-IN", hindi: "hi", hinglish: "hi", punjabi: "pa", tamil: "ta", telugu: "te", kannada: "kn",
    marathi: "mr", bengali: "bn", bangla: "bn", gujarati: "gu", malayalam: "ml", odia: "or", oriya: "or", urdu: "ur", assamese: "as",
  };
  if (byName[base]) return byName[base];
  return (TTS_LOCALES as readonly string[]).includes(base) ? (base as TtsLocale) : null;
}

/** Detect the reply locale from the text itself; the hint breaks ties (e.g. Marathi vs Hindi). */
export function detectLocale(text: string, hint?: string | null): TtsLocale {
  const hinted = normalizeLocale(hint);
  for (const [re, loc] of SCRIPTS) if (re.test(text)) return loc;
  if (/[\u0980-\u09FF]/.test(text)) return hinted === "as" || ASSAMESE_HINT.test(text) ? "as" : "bn";
  if (/[\u0900-\u097F]/.test(text)) return hinted === "mr" || MARATHI_HINT.test(text) ? "mr" : "hi";
  if (hinted) return hinted;
  return HINGLISH_HINT.test(text) ? "hi" : "en-IN";
}

/* ---------- Deterministic multilingual safety (pure regex, no model, well under 1 ms) ---------- */

type Lexicon = { lang: SarvamLangCode; stop: string[]; pain: string[] };

/** Stem + any trailing letters/marks of the same word (only for stems that never start an unrelated word). */
const STEM = "[\\p{L}\\p{M}]*";

/**
 * Explicit inflected forms, native script AND romanized. Order matters only for the `lang` label
 * (Marathi before Hindi so थांबा → mr; Tamil before Kannada for the shared "nillu").
 * Deliberately excluded (false positives on everyday speech), see BARE_STOP for the whole-utterance forms:
 * - "bas" / Punjabi "ruk" alone ("bas thoda aur" = just a bit more), Odia "raha" (Hindi "ho raha hai"), Telugu "chaalu" in Latin
 *   (Hindi "chalu karo" = switch on), English "stop" also fires inside "bus stop" (accepted: errs to safety), Bengali "thama" (Hindi "thama do" = hand it over).
 * - Latin "vali" alone (Hindi "aane vali") — only Tamil forms like "valikkudhu" / "romba vali".
 * - Tamil வலிமை (strength): வலி is matched as a whole word, never as a stem.
 */
const LEXICON: Lexicon[] = [
  {
    lang: "en-IN",
    stop: ["stop", "stop\\s+it", "that'?s\\s+enough", "enough\\s+(?:now|for\\s+today)", "no\\s+more", "halt"],
    pain: [
      "pain", "painful", "paining", "hurts?", "hurting", "aches?", "aching", "dizzy", "dizziness", "chest\\s+pain",
      "can'?t\\s+breathe", "breathless", "short\\s+of\\s+breath",
    ],
  },
  {
    lang: "mr-IN",
    stop: ["thamba", "thamb", "thambva", "bas\\s+kara", "थांबा", "थांब", "थांबवा", "बस\\s+करा"],
    pain: ["dukhta", "dukhtay", "dukhtey", "dukhat\\s+aahe", "दुखतंय", "दुखतं", "दुखते", "दुखतोय", "दुखत\\s+आहे", "वेदना"],
  },
  {
    lang: "hi-IN",
    stop: [
      "ruko", "rukiye", "rukiyega", "ruk\\s+(?:jao|jaiye|jaaiye|jaayiye|ja)", "bas\\s+(?:karo|kijiye|kariye|karein|karen|kar\\s+do)",
      "band\\s+karo", "thehro", "thahro", "theharo",
      "रुको", "रुकिए", "रुकिये", "रुकें", "रुक\\s+जाओ", "रुक\\s+जाइए", "रुक\\s+जाइये", "बस\\s+करो", "बस\\s+कीजिए", "बस\\s+कीजिये",
      "बंद\\s+करो", "ठहरो",
    ],
    pain: [
      "dard", "dardh", "chakkar", "chakar", "saans\\s+(?:phool|nahi\\s+aa)", "dukh\\s+raha", "kasht\\s+ho",
      "दर्द", "दरद", "चक्कर", "सांस\\s+फूल", "साँस\\s+फूल", "सांस\\s+नहीं\\s+आ", "दुख\\s+रहा", "दुखता", "दुखती",
    ],
  },
  {
    lang: "pa-IN",
    stop: ["ਰੁਕੋ", "ਰੁਕ", "ਰੁਕ\\s+ਜਾਓ", "ਬੱਸ\\s+ਕਰੋ", "ਬਸ\\s+ਕਰੋ", "ਬੰਦ\\s+ਕਰੋ"],
    pain: ["peed", "ਦਰਦ", "ਪੀੜ", "ਚੱਕਰ"],
  },
  {
    lang: "ta-IN",
    stop: [
      "nillu", "nillunga", "niruthu", "nirutthu", "niruthunga", "podhum", "pothum",
      "நில்லு", "நில்லுங்க", "நில்லுங்கள்", "நிறுத்து", "நிறுத்துங்க", "நிறுத்துங்கள்", "போதும்",
    ],
    pain: [
      "vali(?:kk?u(?:dhu|thu)|kkirathu|kkudhe)", "(?:romba|konjam|kaal|muttu|kai)\\s+vali", "vali\\s+(?:irukku|iruku)", "mayakkam",
      "வலி", "வலிக்குது", "வலிக்கிறது", "வலிக்குதே", "மயக்கம்",
    ],
  },
  {
    lang: "te-IN",
    stop: ["aagu", "aagandi", "aapu", "aapandi", "ika\\s+chaalu", "chaalu\\s+andi", "chaalandi", "ఆపు", "ఆపండి", "ఆగు", "ఆగండి", "చాలు", "చాలండి"],
    pain: ["noppi", "noppiga", "noppulu", "నొప్పి" + STEM, "నొప్పులు", "కళ్ళు\\s+తిరుగు" + STEM],
  },
  {
    lang: "kn-IN",
    stop: ["nillisi", "nilli", "saaku", "ನಿಲ್ಲಿಸಿ", "ನಿಲ್ಲು", "ನಿಲ್ಲಿ", "ಸಾಕು"],
    pain: ["novu", "novaagtide", "novagtide", "novagutte", "ನೋವು", "ನೋವಾಗ" + STEM, "ತಲೆ\\s+ಸುತ್ತು" + STEM],
  },
  {
    lang: "ml-IN",
    stop: ["nirthu", "nirtthu", "nirthoo", "mathi", "നിർത്ത്", "നിർത്തൂ", "നിർത്തു", "മതി"],
    pain: ["vedana(?:yundu|yanu|ya)?", "thala\\s+karangunnu", "വേദന" + STEM, "തലകറക്കം", "തല\\s+കറങ്ങ" + STEM],
  },
  {
    lang: "bn-IN",
    stop: ["thamo", "thamun", "thamao", "থামো", "থামুন", "থামাও", "থাম", "ব্যস", "আর\\s+না"],
    pain: ["byatha", "betha", "matha\\s+ghur" + STEM, "ব্যথা" + STEM, "মাথা\\s+ঘুর" + STEM],
  },
  {
    lang: "gu-IN",
    stop: ["ubha\\s+raho", "ubho\\s+raho", "thobho", "thobo", "ઊભા\\s+રહો", "ઉભા\\s+રહો", "થોભો", "થોભી\\s+જાઓ", "બસ\\s+કરો", "અટકો"],
    pain: ["dukhe", "dukhavo", "dukhaavo", "દુખે" + STEM, "દુખાવો", "દુઃખાવો", "ચક્કર"],
  },
  {
    lang: "od-IN",
    stop: ["ruha", "ruhantu", "rahantu", "ରୁହ", "ରୁହନ୍ତୁ", "ରହ", "ରହନ୍ତୁ", "ବନ୍ଦ\\s+କର", "ଅଟକ"],
    pain: ["kashta", "kasta", "jantrana", "କଷ୍ଟ" + STEM, "ଯନ୍ତ୍ରଣା" + STEM, "ମୁଣ୍ଡ\\s+ବୁଲ" + STEM],
  },
];

/** Whole-utterance-only stop words ("bas", "bas bas ji", Odia "raha") — ambiguous inside longer sentences. */
const BARE_STOP =
  "^[\\s,.!।]*(?:bas+|enough|raha|ruk|बस|ਬੱਸ|ਬਸ|বাস|બસ)(?:[\\s,.!।]+(?:bas+|enough|raha|ruk|ji|please|बस|जी|ਬੱਸ|ਬਸ|ਜੀ|বাস|બસ))*[\\s,.!।]*$";

const word = (alts: string[]) => "(?<![\\p{L}\\p{M}\\p{N}])(?:" + alts.join("|") + ")(?![\\p{L}\\p{M}\\p{N}])";
const STOP_RES = LEXICON.map((l) => ({ lang: l.lang, re: new RegExp(word(l.stop), "iu") }));
const PAIN_RES = LEXICON.map((l) => ({ lang: l.lang, re: new RegExp(word(l.pain), "iu") }));
const BARE_STOP_RE = new RegExp(BARE_STOP, "iu");
const BARE_LANG: Record<string, SarvamLangCode> = { enough: "en-IN", raha: "od-IN" };

/** Spoken stop words across all 11 languages (native + romanized) → same deterministic Stop path as key 9. */
export const MULTILINGUAL_STOP = new RegExp(BARE_STOP + "|" + word(LEXICON.flatMap((l) => l.stop)), "iu");
/** Pain / dizziness / breathlessness words across all 11 languages. Use detectSafety() to also honour negation. */
export const MULTILINGUAL_PAIN = new RegExp(word(LEXICON.flatMap((l) => l.pain)), "iu");

/** "dard nahi hai", "no pain", "vali illa", "noppi ledu"… → not a pain report. "dard nahi ruk raha" stays pain. */
const NEG_WORD =
  "nahi|nahin|nai|na|nathi|illa|illai|ledu|ledhu|nei|नहीं|नही|ना|नाही|ਨਹੀਂ|ਨਹੀ|இல்லை|இல்ல|లేదు|ಇಲ್ಲ|ഇല്ല|নেই|নাই|নয়|નથી|ନାହିଁ|ନାହି";
const NEG_AFTER = new RegExp(
  "^[\\s,]*(?:(?:bilkul|zara|bhi|to|toh|hi|ab|abhi|ji|koi|बिल्कुल|ज़रा|भी|तो|अब|जी)\\s+)*(?:" + NEG_WORD + ")" +
    "(?:\\s+(?:hai|he|h|hain|ho|hua|ji|raha|rahi|aa\\s+raha|aa\\s+rahi|ho\\s+raha|ho\\s+rahi|andi|chhe|che|है|हो|हुआ|जी|रहा|रही))*" +
    "[\\s]*(?:$|[,.!?।]|\\s(?:and|aur|but|par|lekin|और|पर|लेकिन)\\s)",
  "iu",
);
const NEG_BEFORE = /(?:^|[^\p{L}])(?:no|not|never|without|zero|don'?t|doesn'?t|didn'?t|isn'?t|koi|कोई)\s+(?:\p{L}+\s+)?$/iu;
/** Intensifiers and red flags that make a pain report severe (bahut dard, romba vali, chest pain…). */
const SEVERE =
  /(?<![\p{L}\p{M}])(?:bahut|bohot|bahot|zyada|jyada|very|severe|too\s+much|a\s+lot|chest|breath|breathe|dizzy|romba|chala|tumba|bhayankara|khub|khoob|ghanu|बहुत|ज़्यादा|ज्यादा|सीने|छाती|ਬਹੁਤ|ரொம்ப|చాలా|ತುಂಬಾ|വല്ലാത്ത|ഭയങ്കര|খুব|ખૂબ|ବହୁତ|ଭୀଷଣ)(?![\p{L}\p{M}])/iu;

export type SafetyHit = {
  kind: "stop" | "pain" | null;
  /** Language the trigger word belongs to (null when nothing fired). */
  lang: SarvamLangCode | null;
  /** Pain only: intensifier or red flag present (bahut dard, chest pain, dizzy…). */
  severe: boolean;
  match?: string;
};

function painHit(text: string): { lang: SarvamLangCode; match: string } | null {
  for (const { lang, re } of PAIN_RES) {
    const global = new RegExp(re.source, "giu");
    for (const m of text.matchAll(global)) {
      const at = m.index ?? 0;
      if (NEG_BEFORE.test(text.slice(Math.max(0, at - 24), at))) continue;
      if (NEG_AFTER.test(text.slice(at + m[0].length, at + m[0].length + 40))) continue;
      return { lang, match: m[0] };
    }
  }
  return null;
}

/**
 * Deterministic Stop / Pain spotting on a transcript in any of the 11 languages (no LLM, sub-millisecond).
 * Stop beats pain (both end in the same rest path). Negated pain ("dard nahi hai") does not fire.
 */
export function detectSafety(text: string): SafetyHit {
  const t = text.normalize("NFC").trim();
  if (!t) return { kind: null, lang: null, severe: false };
  if (BARE_STOP_RE.test(t)) {
    const m = t.match(/[^\s,.!।]+/)?.[0] ?? t;
    return { kind: "stop", lang: BARE_LANG[m.toLowerCase()] ?? ttsToSarvam(detectLocale(m, "hi")), severe: false, match: m };
  }
  for (const { lang, re } of STOP_RES) {
    const m = re.exec(t);
    if (m) return { kind: "stop", lang, severe: false, match: m[0] };
  }
  const pain = painHit(t);
  if (pain) return { kind: "pain", lang: pain.lang, severe: SEVERE.test(t), match: pain.match };
  return { kind: null, lang: null, severe: false };
}

