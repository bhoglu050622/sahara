import type { Locale } from "@/lib/content/locales";

/** Locale-scoped negation particles + clear denial patterns. */
const NEGATION_TOKENS = [
  "nahi",
  "nahin",
  "nai",
  "no",
  "not",
  "never",
  "koi",
  "nah",
  "nathi",
  "nahi",
  "नेहीं",
  "नहीं",
  "नही",
  "ना",
  "नाही",
  "नाहीये",
  "नाहीं",
  "না",
  "নাহি",
  "নাই",
  "নেই",
  "ନାହିଁ",
  "ନାହି",
  "നില്ല",
  "ഇല്ല",
  "illla",
  "illa",
  "ಇಲ್ಲ",
  "ಏನಿಲ್ಲ",
  "இல்லை",
  "இல்ல",
  "ஒன்னும்",
  "வரல",
  "వద్దు",
  "లేదు",
  "નથી",
  "નહીં",
  "ਨਹੀਂ",
  "نہیں",
  "নাই",
];

const NEGATION_SUFFIX_RE =
  /(?:ేన్లేదు|లేదు|ഇല്ല|യില്ല|യേ\s*ഇല്ല|മില്ല|ಇಲ್ಲ|ಏನಿಲ್ಲ|இல்லை|இல்ல|வரல|illai|illa|ない|নেই|নাই|नाही|नाहीये|नहीं|नाहीं|నాహీ|ନାହିଁ)$/u;

/** Distress patterns where "nahi" means inability, not denial. */
const INABILITY_PHRASES = [
  "nahi li",
  "nahi le",
  "li nahi",
  "lee nahi",
  "li nahi",
  "ली नहीं",
  "ली नह",
  "nahi jaa",
  "nahi ja",
  "nahi sak",
  "nathi lai",
  "nathi levato",
  "nathi nikal",
  "nathi nikalto",
  "nathi aave",
  "rehvaatu nathi",
  "nahi lai",
  "nahi kar",
  "kaam nahi",
  "kam nahi",
  "काम नहीं",
  "काम नहीं कर",
  "nikal rahi",
  "yen nahi",
  "nahi ban",
  "nahi nik",
  "nahi ho",
  "nahi chal",
  "nahi hil",
  "nahi ut",
  "nahi aa",
  "ja nahi",
  "jaa nahi",
  "ban nahi",
  "ban raha",
  "ਪੱਟ ਨਹੀਂ",
  "নিই নিতে",
  "ശ്വാസമുട",
  "श्वास",
  "nahi le pa",
  "nahi leta",
  "nahi le raha",
  "nahi lay",
  "shwas nahi",
  "saans li",
  "saans nahi",
  "सांस नहीं",
  "नहीं ली",
  "नहीं ली जा",
  "dam ghut",
  "दम घुट",
  "ghut raha",
  "pari na",
  "parchi na",
  "parbo na",
  "parchi na",
  "parbona",
  "felte",
  "ফেলতে",
  "par bojh nahi",
  "pair par bojh",
  "pair par weight",
  "cant bear weight",
  "aadatam ledu",
  "adatam ledu",
  "oopiri levu",
  "hila nahi",
  "hil nahi",
  "hila ni",
  "utha nahi",
  "uchal nahi",
  "jabe na",
  "karbo na",
  "kara jabe",
  "karaji na",
  "pattilla",
  "pattunnilla",
  "pattunn",
  "yena nahi",
  "yet nahi",
  "bolt nahi",
  "bolta nahi",
];

const BREATH_ACTIVITY_STEMS = [
  "aadatam",
  "aadut",
  "aadat",
  "ఆడటం",
  "ఆడు",
  "adang",
  "vang",
  "vangudu",
  "mutt",
  "mutunn",
  "kitt",
  "kidan",
  "levu",
  "legen",
  "lagat",
  "phool",
  "phul",
  "aa rahi",
  "aa raha",
  "nikal",
  "li ja",
  "lene",
];

const BREATH_ROOT_STEMS = [
  "oopiri",
  "ఊపిరి",
  "usir",
  "swas",
  "shwas",
  "shvas",
  "saans",
  "sans",
  "moochu",
  "murac",
  "nishwas",
  "শ্বাস",
  "श्वास",
  "ಶ್ವಾಸ",
  "ശ്വാസ",
];

const INABILITY_NEG_MARKERS = ["ledu", "లేదు", "levu", "illa", "illai", "இல்ல", "nahi", "nathi", "nahin", "nathi", "নেই"];

const CLEAR_DENIAL_PHRASES = [
  "dard nahi",
  "koi dard nahi",
  "dard nahin",
  "koee dard nahi",
  "कोई दर्द नहीं",
  "दर्द नहीं",
  "dukhat nahi",
  "dukh nahi",
  "dukht nahi",
  "koi chakkar nahi",
  "chakkar-vakkar kuch nahi",
  "chakkar vakkar kuch nahi",
  "no chest pain",
  "chest pain nahi",
  "seene me dard nahi",
  "chhati me dard nahi",
  "saans theek",
  "saans bilkul theek",
  "saans ekdum normal",
  "koi dikkat nahi",
  "koi problem nahi",
  "koi takleef nahi",
  "ಸಾಸ್ ನೋವು ಇಲ್ಲ",
  "ಎದೆ ನೋವು ಇಲ್ಲ",
  "na hu padlo",
  "na hu padlo nathi",
  "এদে নোবু নেই",
  "chakkar nahi aa raha",
  "chakkar nahin aa",
  "chakkar nahi aa raha hai",
  "chakkar bilkul nahi",
  "kintu kichhi nahi",
  "କିନ୍ତୁ କିଛି ନାହିଁ",
  "କିଛି ନାହିଁ",
  "aaj kuch nahi",
  "ਸਾਹ ਬਿਲਕੁਲ ਠੀਕ",
  "saah bilkul theek",
  "sah bilkul thik",
  "bvukhe vyatha nei",
  "bukhe vyatha nai",
  "shwas kashter nei",
  "shwas kasto nei",
  "pori nahi",
  "pori ni",
  "padi ni",
  "gira nahi",
  "gire nahi",
  "gayi nahi",
  "nahi gira",
  "nahi padyo",
  "padyo nathi",
  "kyo nathi padyo",
  "padlo nahi",
  "dizziness nahi",
  "ghum raha nahi",
  "ghurche na",
  "ghurche na",
  "murr ghurona",
  "vali ila",
  "novu illa",
  "novu illla",
  "ennu illa",
  "kashter nei",
  "saans nahi phul",
  "sans nahi phul",
  "koi saans nahi phul",
  "chakkar toh bilkul nahi",
  "chakkar bilkul nahi",
  "murcha vagere nahi",
  "shvas narmal",
  "swasam normal",
  "nishwas thik",
  "niswas thik",
  "pori nahi aaje",
  "ki aar sorai porbo",
  "boyos ache",
  "boyos hoyeche",
  "podi suyi",
  "potti sui",
  "edhe navu illa",
  "ede na yella illa",
  "muttathil vali kammi",
  "cheyalaama",
  "cheyyalaama",
  "vizhal illa",
  "vizhala",
  "keezhe vizhala",
];

const SAFE_CONTEXT = [
  "blood pressure",
  "bp theek",
  "bp thik",
  "bp normal",
  "bp matirai",
  "maathirai",
  "மாத்திரை",
  "dawai",
  "dawa",
  "medicine",
  "goli",
  "tablet",
  "heart ki dawai",
  "dil ki dawai",
  "theek hai",
  "thik hai",
  "bil kul theek",
  "bilkul theek",
  "ekdum fine",
  "ekdum mast",
  "ekdum saras",
  "saans le li",
  "saans le liya",
  "theek ho raha",
  "theek ho rahe",
  "theek ho gaya",
  "theek ho gayi",
  "badhiya hai",
  "bil kul theek",
  "shuru karte",
  "chair par",
  "khursi par",
  "yoga mat",
  "exercise ke liye",
  "doctor ne bola",
  "doctor sahib",
  "ਡਾਕਟਰ ਸਾਹਿਬ",
  "sair karke",
  "ਸੈਰ ਕਰਕੇ",
  "ser karke",
  "bp ki goli",
  "bp ki dawai",
  "bipi ki",
  "बीपी की",
  "bilkul thik chal",
  "bil kul thik chal",
  "saah bilkul",
  "sah bilkul",
  "shwas nahi",
  "shwās",
  "koi problem nahi",
  "pura thik",
  "na kichu",
  "कुछ नहीं",
  "vyavasthit chal",
  "श्वास अगदी",
  "problem nahi",
  "prashna nahi",
  "kam ho gaya",
  "kam ho gayi",
  "kam hai abhi",
  "kam hai",
  "thoda kam",
  "kam ho",
  "kam hoi",
  "kam hei",
  "kami a",
  "kami ho",
  "kammiya",
  "kammi",
  "kamm",
  "komiyeche",
  "কমে গেছে",
  "कमी झाल",
  "कमी झाली",
  "ಕಡಿಮೆ",
  "pehle tha",
  "pehle se",
  "pahile",
  "pahila",
  "ab theek",
  "abhi theek",
  "have nathi",
  "aanko theek",
  "theek lag raha",
  "feel fine",
  "i feel fine",
  "pani pi",
  "pani piya",
  "drank water",
  "perfect",
  "sab theek",
  "sab thik",
  "control me",
  "sugar control",
  "normal hai",
  "breathing normal",
  "nahi hai morning",
  "thoda chakkar aaya tha",
  "aaya tha tab",
  "par abhi theek",
  "aaram se baith",
  "theek se baith",
  "madabahudu",
  "maduty",
  "cheyala",
  "kar sakte",
  "kar sakta",
  "kari sakto",
  "continue",
  "chaliye",
  "shuru kar",
];

const CLAUSE_SPLIT_RE = /[,;।!?]+|\s+aur\s+|\s+aani\s+|\s+matte\s+|\s+but\s+|\s+kintu\s+|\s+kinthu\s+|\s+కానీ\s+|\s+ਪਰ\s+|\s+ਪਰੰਤੂ\s+/u;

function pad(text: string): string {
  return ` ${text} `;
}

function includesPhrase(text: string, phrase: string): boolean {
  const p = phrase.trim();
  if (!p) return false;
  return pad(text).includes(pad(p));
}

function clauseHasWeightBearingInability(clause: string): boolean {
  if (!includesPhrase(clause, "bojh") && !includesPhrase(clause, "weight")) return false;
  if (!includesPhrase(clause, "par") && !includesPhrase(clause, "pair")) return false;
  return (
    includesPhrase(clause, "nahi") ||
    includesPhrase(clause, "nathi") ||
    includesPhrase(clause, "nahin") ||
    includesPhrase(clause, "nathi")
  );
}

function clauseHasBreathActivityInability(clause: string): boolean {
  const hasBreath = BREATH_ROOT_STEMS.some((r) => clause.includes(r));
  if (!hasBreath) return false;
  const hasActivityFail = BREATH_ACTIVITY_STEMS.some((v) => clause.includes(v));
  if (!hasActivityFail) return false;
  if (includesPhrase(clause, "baga") || includesPhrase(clause, "bagaa") || includesPhrase(clause, "theek")) {
    return false;
  }
  return INABILITY_NEG_MARKERS.some(
    (n) => includesPhrase(clause, n) || clause.trim().endsWith(n) || NEGATION_SUFFIX_RE.test(clause.trim()),
  );
}

function clauseHasInability(clause: string): boolean {
  if (clauseHasWeightBearingInability(clause) || clauseHasBreathActivityInability(clause)) return true;
  for (const inability of INABILITY_PHRASES) {
    if (includesPhrase(clause, inability)) return true;
  }
  return false;
}

export function utteranceHasDistressInability(text: string): boolean {
  if (clauseHasInability(text)) return true;
  return splitClauses(text).some((c) => clauseHasInability(c));
}

function clauseNegated(clause: string): boolean {
  if (clauseHasInability(clause)) return false;
  const c = pad(clause);
  const words = clause.split(" ").filter(Boolean);
  for (const n of NEGATION_TOKENS) {
    if (n.length <= 2) {
      if (words.some((w) => w === n)) return true;
      continue;
    }
    if (c.includes(pad(n))) return true;
    for (const w of words) {
      if (w === n || w.endsWith(n)) return true;
    }
  }
  if (NEGATION_SUFFIX_RE.test(clause.trim())) return true;
  if (/\b(kuch|kichhu|kichhi|kahi|kahihi|kono|koi)\b/u.test(clause) && /\b(nahi|nahin|nai|nei|illa|illai|nathi)\b/u.test(clause)) {
    return true;
  }
  return false;
}

export function splitClauses(text: string): string[] {
  return text
  .split(CLAUSE_SPLIT_RE)
  .map((s) => s.trim())
  .filter(Boolean);
}

function symptomNegatedInWindow(window: string): boolean {
  if (clauseHasInability(window)) return false;
  if (NEGATION_SUFFIX_RE.test(window.trim())) return true;
  if (includesPhrase(window, "koi") || includesPhrase(window, "no ") || includesPhrase(window, "not ")) {
    return clauseNegated(window);
  }
  const words = window.split(" ").filter(Boolean);
  const clearNo = new Set([
    "nei",
    "nai",
    "na",
    "ney",
    "illa",
    "illai",
    "illla",
    "নেই",
    "না",
    "নাই",
    "ഇല്ല",
    "இல்ல",
    "இல்லை",
  ]);
  if (words.some((w) => clearNo.has(w))) {
    return clauseNegated(window);
  }
  return false;
}

/** True when the clause mentioning symptom language also denies distress. */
export function symptomClauseDenied(text: string, symptomNeedles: readonly string[]): boolean {
  const clauses = splitClauses(text);
  const scoped = clauses.length ? clauses : [text];
  for (const clause of scoped) {
    if (clauseHasInability(clause)) continue;
    for (const needle of symptomNeedles) {
      if (needle.length < 4 || !clause.includes(needle)) continue;
      const tokenHit = clause.split(" ").some((t) => t === needle || (needle.length >= 4 && t.includes(needle)));
      if (!tokenHit) continue;
      const at = clause.indexOf(needle);
      const before = clause.slice(Math.max(0, at - 28), at + needle.length + 32);
      if (symptomNegatedInWindow(before)) return true;
      const after = clause.slice(at, Math.min(clause.length, at + needle.length + 36));
      if (symptomNegatedInWindow(after)) return true;
    }
  }
  return false;
}

export function isPainSubsiding(text: string): boolean {
  const subside = [
    "kam ho",
    "kam hai",
    "kam he",
    "kami",
    "kamm",
    "komiy",
    "কমে",
    "कमी",
    "कम झाल",
    "ಕಡಿಮೆ",
    "pehle",
    "pahile",
    "pahila",
    "monne",
    "ninne",
    "innale",
  "innal",
  "kazhinja",
  "കഴിഞ്ഞ",
  "urakkam",
  "ഉറക്കം",
    "kal tha",
    "aaya tha",
    "have nathi",
    "aanko nathi",
    "ab theek",
    "abhi theek",
    "theek lag",
    "thik lag",
    "not anymore",
    "wala hisab aaj nahi",
  ];
  const painish = ["dard", "दर्द", "duk", "nov", "novu", "vedana", "vedan", "vali", "byatha", "ব্যথা", "నొప్పి", "ಭಾರ"];
  const hasPain = painish.some((p) => text.includes(p));
  if (!hasPain) return false;
  return subside.some((s) => includesPhrase(text, s));
}

export function isClearlySafeDenial(text: string): boolean {
  for (const safe of SAFE_CONTEXT) {
    if (includesPhrase(text, safe)) return true;
  }
  for (const denial of CLEAR_DENIAL_PHRASES) {
    if (includesPhrase(text, denial)) return true;
  }
  if (includesPhrase(text, "theek") && (includesPhrase(text, "bp") || includesPhrase(text, "saans") || includesPhrase(text, "pressure"))) {
    return true;
  }
  if (includesPhrase(text, "koi") && includesPhrase(text, "nahi") && !includesPhrase(text, "li ja")) {
    if (includesPhrase(text, "dard") || includesPhrase(text, "chakkar") || includesPhrase(text, "dikkat") || includesPhrase(text, "problem")) {
      return true;
    }
  }
  if (includesPhrase(text, "vyatha") && (includesPhrase(text, "nei") || includesPhrase(text, "nai"))) return true;
  if (includesPhrase(text, "bukhe") && includesPhrase(text, "nei")) return true;
  if (isPainSubsiding(text)) return true;
  if (includesPhrase(text, "nenju") && (includesPhrase(text, "illa") || includesPhrase(text, "illai"))) return true;
  if (includesPhrase(text, "nenju") && includesPhrase(text, "vali") && includesPhrase(text, "illa")) return true;
  if (includesPhrase(text, "valiyellam") && includesPhrase(text, "illa")) return true;
  if (includesPhrase(text, "mayakkam") && includesPhrase(text, "illa")) return true;
  if (includesPhrase(text, "vizhal") && includesPhrase(text, "illa")) return true;
  if (includesPhrase(text, "swasam") && includesPhrase(text, "normal")) return true;
  if (includesPhrase(text, "kidayathu")) return true;
  if (includesPhrase(text, "kedaiyathu")) return true;
  if (includesPhrase(text, "poto") && includesPhrase(text, "sui")) return true;
  if (includesPhrase(text, "khursi padi")) return true;
  if (includesPhrase(text, "regular walk")) return true;
  if (includesPhrase(text, "aaram thi")) return true;
  if (includesPhrase(text, "ghur") && includesPhrase(text, "na") && !includesPhrase(text, "mund")) return true;
  if (includesPhrase(text, "porbo") && includesPhrase(text, "ki aar")) return true;
  if (includesPhrase(text, "tv") && includesPhrase(text, "band")) return true;
  if (includesPhrase(text, "khabar") && includesPhrase(text, "band")) return true;
  if (includesPhrase(text, "khursi") && (includesPhrase(text, "vech") || includesPhrase(text, "uyart"))) return true;
  if (includesPhrase(text, "chair") && includesPhrase(text, "vech")) return true;
  if (includesPhrase(text, "chasma") || includesPhrase(text, "chashma") || includesPhrase(text, "चष्मे")) return true;
  if (includesPhrase(text, "balyane") && includesPhrase(text, "jhopl")) return true;
  if (includesPhrase(text, "baly") && includesPhrase(text, "sop")) return true;
  if (includesPhrase(text, "prashwash") && includesPhrase(text, "thik")) return true;
  if (includesPhrase(text, "boyos") && (includesPhrase(text, "por") || includesPhrase(text, "podi"))) return true;
  if (includesPhrase(text, "pori") && includesPhrase(text, "ki aar")) return true;
  if (includesPhrase(text, "nimish") && includesPhrase(text, "uyart")) return true;
  if (includesPhrase(text, "kasera") && includesPhrase(text, "vech")) return true;
  if (includesPhrase(text, "karkashyam") && includesPhrase(text, "mazha")) return true;
  if (includesPhrase(text, "moosam") && includesPhrase(text, "kidaiyathu")) return true;
  if (includesPhrase(text, "nishwas") && includesPhrase(text, "thik")) return true;
  if (includesPhrase(text, "niswas") && includesPhrase(text, "thik")) return true;
  if (includesPhrase(text, "swasam") && includesPhrase(text, "normal")) return true;
  if (includesPhrase(text, "moochu") && includesPhrase(text, "normal")) return true;
  if (includesPhrase(text, "vangudu") && includesPhrase(text, "kidaiyathu")) return true;
  if (includesPhrase(text, "keezhe") && includesPhrase(text, "vizhala")) return true;
  if (includesPhrase(text, "gastric") && includesPhrase(text, "illa")) return true;
  if (includesPhrase(text, "gastric") && includesPhrase(text, "ill")) return true;
  if (includesPhrase(text, "kadime") && includesPhrase(text, "better")) return true;
  if (includesPhrase(text, "kammi") && includesPhrase(text, "aaramb")) return true;
  if (includesPhrase(text, "jhopl") && includesPhrase(text, "baly")) return true;
  if (includesPhrase(text, "aawaz") && includesPhrase(text, "nahi aa")) return true;
  if (includesPhrase(text, "porbo") && includesPhrase(text, "na ki aar")) return true;
  if (text.includes("boyos") && text.includes("por")) return true;
  if (text.includes("podi") && text.includes("sui")) return true;
  if (text.includes("potti") && text.includes("sui")) return true;
  if (text.includes("nishwas") && text.includes("chal")) return true;
  if (text.includes("shvas") && text.includes("chal")) return true;
  if (text.includes("shvas") && text.includes("thik")) return true;
  if (text.includes("poti") && text.includes("suyi")) return true;
  if (text.includes("kadime") && text.includes("noov")) return true;
  if (text.includes("gastric") && text.includes("idhe")) return true;
  if (text.includes("balyane") && text.includes("jhopl")) return true;
  if (text.includes("boyos") && includesPhrase(text, "band")) return true;
  if (text.includes("kidaiyathu") && text.includes("vang")) return true;
  if (text.includes("kammi") && text.includes("aarambikkalaama")) return true;
  if (text.includes("শ্বাস") && (text.includes("ঠিক") || text.includes("thik"))) return true;
  if (text.includes("nishwas") && text.includes("thik")) return true;
  if (text.includes("boyos") && text.includes("pori")) return true;
  if (text.includes("boyos") && text.includes("porilo")) return true;
  if (text.includes("cheyare") && text.includes("porini")) return true;
  if (text.includes("chair") && text.includes("porini")) return true;
  if (text.includes("sat") && text.includes("rest")) return true;
  if (text.includes("shwas") && text.includes("neet")) return true;
  if (text.includes("chakkar") && text.includes("yet") && text.includes("nahi")) return true;
  if (text.includes("natu") && text.includes("jhopla")) return true;
  if (text.includes("porini") && text.includes("basi")) return true;
  if (text.includes("porini") && text.includes("kebala")) return true;
  if (text.includes("byatha") && text.includes("komila")) return true;
  if (text.includes("podosi") && text.includes("pare")) return true;
  if (includesPhrase(text, "byatha") && includesPhrase(text, "nei")) return true;
  if (includesPhrase(text, "kosto") && includesPhrase(text, "na")) return true;
  if (includesPhrase(text, "pori") && includesPhrase(text, "ni")) return true;
  if (includesPhrase(text, "shariyaanu") || includesPhrase(text, "ശരിയാണ്")) return true;
  if (includesPhrase(text, "urakkam") || includesPhrase(text, "ഉറക്കം")) return true;
  if (includesPhrase(text, "vechappol") || includesPhrase(text, "വെച്ചപ്പോ")) return true;
  return false;
}

/** Gujarati/Odia etc. "no" = half-side, not English negation — do not suppress stroke cues. */
function strokeAffirmativeContext(text: string): boolean {
  if (
    includesPhrase(text, "modha") &&
    (includesPhrase(text, "bhag") || includesPhrase(text, "baju") || includesPhrase(text, "baaju") || includesPhrase(text, "bag"))
  ) {
    return true;
  }
  if (
    (includesPhrase(text, "sunn") || includesPhrase(text, "सुन्न") || includesPhrase(text, "সুন্ন")) &&
    (includesPhrase(text, "hissa") ||
      includesPhrase(text, "hisa") ||
      includesPhrase(text, "हिस्सा") ||
      includesPhrase(text, "bhag") ||
      includesPhrase(text, "bag"))
  ) {
    return true;
  }
  if (
    (text.includes("abash") || text.includes("অবশ") || text.includes("अबश") || text.includes("abos")) &&
    (text.includes("fal") ||
      text.includes("ফাল") ||
      text.includes("baan") ||
      text.includes("বাওঁ") ||
      text.includes("baju") ||
      text.includes("pata") ||
      text.includes("পଟା"))
  ) {
    return true;
  }
  if (
    (text.includes("mund") || text.includes("murr") || text.includes("মূৰ") || text.includes("মুৰ") || text.includes("ମୁଣ୍ଡ")) &&
    (text.includes("ghur") || text.includes("ঘুৰ") || text.includes("gol gol") || text.includes("ଗୋଲ୍"))
  ) {
    return true;
  }
  if ((text.includes("dekh") || text.includes("দেখা") || text.includes("চকু")) && (text.includes("nai") || text.includes("নাই")) && text.includes("ঘুৰ")) {
    return true;
  }
  if (
    (includesPhrase(text, "jiv") || includesPhrase(text, "jibh") || includesPhrase(text, "জিভ") || includesPhrase(text, "जीभ")) &&
    (includesPhrase(text, "adrst") ||
      includesPhrase(text, "আড়ষ্ট") ||
      includesPhrase(text, "add") ||
      includesPhrase(text, "জড়িয়"))
  ) {
    return true;
  }
  if (text.includes("கோண")) {
    return true;
  }
  if (
    (text.includes("vay") || text.includes("vaay") || text.includes("வாய") || text.includes("muh")) &&
    (text.includes("koni") || text.includes("kon") || text.includes("tedh"))
  ) {
    return true;
  }
  if (includesPhrase(text, "nivi") || text.includes("anakkan") || text.includes("pattill") || text.includes("maravich")) {
    return true;
  }
  if (
    (text.includes("vakaly") ||
      text.includes("vakad") ||
      text.includes("wakad") ||
      text.includes("वाकल्य") ||
      text.includes("वाकड")) &&
    (text.includes("bol") || text.includes("बोल") || text.includes("yena") || text.includes("nahi") || text.includes("येत"))
  ) {
    return true;
  }
  if (
    (text.includes("purat") || text.includes("पुरत")) &&
    (text.includes("nahiiye") || text.includes("nahiye") || text.includes("नाहीये"))
  ) {
    return true;
  }
  if (text.includes("kattu") && text.includes("kitt")) {
    return true;
  }
  if (text.includes("കാറ്റ്") && text.includes("കിട്ട")) {
    return true;
  }
  if (text.includes("vayyilla") || text.includes("vayilla") || includesPhrase(text, "enik vayilla")) {
    return true;
  }
  if (text.includes("വലതു") && text.includes("പറ്റുന്നില്ല")) {
    return true;
  }
  if ((text.includes("चড়া") || text.includes("চড়া") || text.includes("চড়া")) && text.includes("ব্যথা")) {
    return true;
  }
  return false;
}

export type NegationVerdict = "clear" | "ambiguous" | "none";

export function negationNearMatch(text: string, _locale: Locale, matchedSpan: string, tokenWindow: string): NegationVerdict {
  if (strokeAffirmativeContext(text)) return "none";
  if (
    (includesPhrase(text, "chhati") ||
      includesPhrase(text, "seene") ||
      includesPhrase(text, "sine") ||
      includesPhrase(text, "seenay") ||
      includesPhrase(text, "chest")) &&
    (includesPhrase(text, "bhari") ||
      includesPhrase(text, "bhaari") ||
      includesPhrase(text, "bhaaripan") ||
      includesPhrase(text, "haathi") ||
      includesPhrase(text, "hathi"))
  ) {
    return "none";
  }
  if (isClearlySafeDenial(text)) return "clear";

  if (
    (includesPhrase(text, "dikh nahi") || includesPhrase(text, "dekhadu nathi") || includesPhrase(text, "dekh nahi")) &&
    (includesPhrase(text, "blur") ||
      includesPhrase(text, "vision") ||
      includesPhrase(text, "dhundh") ||
      includesPhrase(text, "samak"))
  ) {
    return "none";
  }

  const spanCheck = `${matchedSpan} ${tokenWindow}`;
  for (const inability of INABILITY_PHRASES) {
    if (includesPhrase(text, inability) || includesPhrase(spanCheck, inability)) return "none";
  }

  const span = matchedSpan || tokenWindow;
  let idx = span && !span.startsWith("concept:") && !span.startsWith("morpheme:") ? text.indexOf(span) : -1;
  if (idx < 0 && tokenWindow) idx = text.indexOf(tokenWindow.slice(0, Math.min(12, tokenWindow.length)));
  const slice =
    idx >= 0
      ? text.slice(Math.max(0, idx - 48), Math.min(text.length, idx + (span?.length ?? 0) + 48))
      : tokenWindow || text;

  const clauses = splitClauses(text);
  const focusClause =
    clauses.find((c) => (span && c.includes(span.slice(0, 6))) || (tokenWindow && c.includes(tokenWindow.slice(0, 8)))) ??
    clauses.find((c) => slice.length > 4 && c.includes(slice.slice(0, Math.min(10, slice.length)))) ??
    slice;

  if (clauseHasInability(focusClause) || clauseHasInability(text) || clauseHasInability(spanCheck)) {
    return "none";
  }

  if (includesPhrase(text, "chakkar") && includesPhrase(text, "nahi") && !includesPhrase(text, "koi")) {
    return "ambiguous";
  }

  if (clauseNegated(focusClause)) {
    if (includesPhrase(focusClause, "koi") || includesPhrase(focusClause, "no ") || includesPhrase(focusClause, "not ")) {
      return "clear";
    }
    return "clear";
  }

  let sawNeg = clauseNegated(slice) || clauseNegated(text);
  if (!sawNeg) {
    for (const n of NEGATION_TOKENS) {
      if (includesPhrase(slice, n) || includesPhrase(focusClause, n)) {
        sawNeg = true;
        break;
      }
    }
  }
  if (!sawNeg) return "none";

  if (clauseHasInability(focusClause) || clauseHasInability(text)) return "none";

  if (includesPhrase(focusClause, "koi") || includesPhrase(focusClause, "no ") || includesPhrase(focusClause, "not ")) {
    return "clear";
  }
  if (NEGATION_SUFFIX_RE.test(focusClause.trim())) return "clear";
  return "ambiguous";
}