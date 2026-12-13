import { normalizeText } from "./normalize";

/** Gentle stop intents (substring match on normalized text). */
const STOP_PHRASES = [
  "रुको रुको",
  "रुक जाओ",
  "रुक जाइए",
  "रुकिए",
  "ruko ruko",
  "ruk jao",
  "ruk jaiye",
  "ਰੁਕੋ ਰੁਕੋ",
  "ਰੁਕ ਜਾਓ",
  "bas karo",
  "bas kar do",
  "bas band",
  "bas pu",
  "aur nahi hoga",
  "aur nahi ho sakta",
  "ab aur nahi",
  "main aur nahi",
  "chhod do",
  "chhor do",
  "rehne do",
  "rahne do",
  "band karo",
  "band kar do",
  "stop kar",
  "phone kato",
  "phone kat",
  "phon kato",
  "kato mera",
  "kat do mera",
  "ਫੋਨ ਕੱਟ",
  "बस करो",
  "रहने दो",
  "बंद करो",
  "ਅੱਗੇ ਨਹੀਂ",
  "ਬੱਸ ਕਰੋ",
  "ਬੰਦ ਕਰ",
  "ਹੁਣ ਬੰਦ",
  "থাক",
  "বাদ দিয়",
  "বন্ধ কর",
  "போதும்",
  "நிறுத்த",
  "போதும் போதும்",
  "చాలు",
  "ఆపు",
  "ಸಾಕು",
  "ನಿಲ್ಲಿಸ",
  "മതി",
  "നിർത്ത",
  "બસ કરો",
  "બંધ કર",
  "ଥାଉ",
  "ବନ୍ଦ",
  "بس کریں",
  "رہنے دیں",
  "khatam karo",
  "ho gaya bas",
  "bahut ho gaya",
  "ab nahi hoga",
  "যথেষ্ট",
  "নকৰো",
  "নকর",
  "ষ্টপ",
  "ଛାଡ଼",
  "मतिः",
  "മതി",
  "നിർത്ത",
  "ഒത്തു",
  "വെച്ചേക്ക",
  "போதும்",
  "விட மு",
  "ஸ்டாப்",
  "ಬಸ कर",
  "ಬಸ",
  "बस झाल",
  "नाही जम",
  "बंद कर",
  "మజ్గా",
  "చాలు",
  "నాకు నక",
  "ଛାଡ଼ନ୍ତୁ",
  "ଆଉ ମୋତେ",
  "একো নকৰ",
  "ষ্টপ কৰা",
  "ഒത്തു നിർത്ത",
  "ഫോൺ വെച്ച",
  "ஸ்டாப் பண்ண",
  "போதும் பா",
  "bas zhala",
  "bas zala",
  "bas kara",
  "बस करा",
  "thamb jara",
  "थांब जरा",
  "jau de",
  "जाऊ दे",
  "aj nako",
  "aj nahi",
  "pur zale",
  "थकलोय",
  "ajibat nahi",
  "nahin jamanar",
  "जमणार",
  "नाही जमणार",
  "jhala bab",
  "jamnar nahi",
  "aaj nako",
  "aaj nahi hoga",
  "mujhse ye sab",
  "kasrat thati",
  "kasrat nathi",
  "chadi bandh",
  "hor nahi kar",
  "punjabi stop",
  "nahi jam",
  "jamanar",
  "vayalla",
  "vittam",
  "thalypariyam",
  "podhum",
  "podhupa",
  "exercise podhum",
  "phone kato mera",
  "phon kato mera",
  "ഫോൺ വെച്ചേക്ക",
  "താല്പര്യമില്ല",
  "इसी तरह के",
  "hor nahi kar sak",
  "ਹੁਣ ਮੈਂ ਹੋਰ",
  "phone kato mera",
  "போதும் பா",
  "podhum",
  "podhupa",
  "போதும்பா",
  "jamnar",
  "nahi jamanar",
  "ਫੋਨ ਕੱਟੋ ਮੇਰਾ",
  "ਕੱਟੋ ਮੇਰਾ",
  "ਬਹੁਤ ਹੋ ਗਿਆ",
  "enikk vayyilla",
  "enik vayilla",
  "enikk vayilla",
  "ithu mathi",
  "ippo mathi",
  "ippo podhum",
  "podhum ipp",
  "vayyilla",
  "nahi jamanar",
  "nahi jamnar",
  "hor nahi karu",
  "hor nahi kar",
  "aithu pothum",
  "aithu mathi",
  "bas zhala",
  "bas jhala",
  "enikku vayilla",
  "enikk vayilla",
  "enik vayyilla",
  "enikk vayyilla",
  "vidam",
  "vittalam",
  "mathi ippo",
  "enikku vayya",
  "enikk vayya",
  "phone nillisu",
  "nillisu",
  "kattu",
  "ide nillisu",
  "എനിക്ക് വയ്യ",
  "വയ്യ ഇനി",
  "nahi jamanar aaj",
];

const WEAK_STOP = new Set(["bas"]);
const STRONG_STOP_FIRST = new Set(["ruko", "rukiye", "ruk", "stop", "wait", "enough", "band", "tham", "থাম"]);

function pad(text: string): string {
  return ` ${text} `;
}

function includesPhrase(text: string, phrase: string): boolean {
  const p = phrase.trim();
  if (!p) return false;
  return pad(text).includes(pad(p));
}

export function matchesStopPhrase(raw: string): boolean {
  const text = normalizeText(raw);
  if (!text) return false;
  if (text.includes("ਟੀ") && text.includes("ਬੰਦ")) return false;
  if (
    includesPhrase(text, "tv") ||
    includesPhrase(text, "khabar") ||
    includesPhrase(text, "खबर") ||
    includesPhrase(text, "khbar")
  ) {
    if (includesPhrase(text, "band") || includesPhrase(text, "ਬੰਦ") || text.includes("ਬੰਦ")) return false;
  }
  if (includesPhrase(text, "boyos") && includesPhrase(text, "band")) return false;
  const words = text.split(" ").filter(Boolean);
  if (words.length === 0) return false;

  for (const phrase of STOP_PHRASES) {
    if (includesPhrase(text, phrase)) return true;
  }

  if (words.length === 1) {
    const w = words[0]!;
    if (w === "रुको" || w === "रुक" || w === "बस" || w === "ਰੁਕੋ" || w === "ਬੱਸ") return true;
    if (WEAK_STOP.has(w) || STRONG_STOP_FIRST.has(w)) return true;
    if (w === "thak" || w === "mati" || w === "saku" || w === "chalu") return true;
    return false;
  }

  const first = words[0]!;
  if (WEAK_STOP.has(first) && words.length > 1) {
    const rest = words.slice(1).join(" ");
    if (includesPhrase(rest, "karo") || includesPhrase(rest, "kar") || includesPhrase(rest, "band") || includesPhrase(rest, "ho gaya")) {
      return true;
    }
    return false;
  }

  if (STRONG_STOP_FIRST.has(first) && words.length <= 3) return true;

  if (includesPhrase(text, "nahi kar sak") || includesPhrase(text, "nahi ho sak") || includesPhrase(text, "nahi karna")) {
    return true;
  }

  return false;
}