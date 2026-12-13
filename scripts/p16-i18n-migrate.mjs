/**
 * One-shot migration for v2-P1.6 — run from repo root: node scripts/p16-i18n-migrate.mjs
 */
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "src/lib/i18n/messages");
const locales = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));

const PROMOTE_PAIRS = [
  ["landing.callTitle", "landing.callTitleSub"],
  ["landing.callLead", "landing.callLeadSub"],
  ["landing.callStep1Title", "landing.callStep1Sub"],
  ["landing.callStep2Title", "landing.callStep2Sub"],
  ["landing.callStep3Title", "landing.callStep3Sub"],
  ["landing.callStep4Title", "landing.callStep4Sub"],
  ["landing.callStep1Note", "landing.callStep1NoteSub"],
  ["landing.callStep2Note", "landing.callStep2NoteSub"],
  ["landing.callStep3Note", "landing.callStep3NoteSub"],
  ["landing.callStep4Note", "landing.callStep4NoteSub"],
  ["landing.closeTitle", "landing.closeTitleSub"],
  ["landing.todayTitle", "landing.todayTitleSub"],
  ["landing.market", "landing.marketSub"],
  ["landing.safetyTitle", "landing.safetyTitleSub"],
  ["landing.safetyFoot", "landing.safetyFootSub"],
  ["landing.safetyHearText", "landing.safetyHearTextSub"],
  ["landing.safetyStopText", "landing.safetyStopTextSub"],
  ["landing.safetyAlertText", "landing.safetyAlertTextSub"],
  ["landing.safetyReplyText", "landing.safetyReplyTextSub"],
  ["landing.honestToday", "landing.honestTodaySub"],
  ["landing.honestNext", "landing.honestNextSub"],
  ["landing.ledger.todayCall", "landing.ledger.todayCallSub"],
  ["landing.ledger.nextCall", "landing.ledger.nextCallSub"],
  ["landing.ledger.todayWa", "landing.ledger.todayWaSub"],
  ["landing.ledger.nextWa", "landing.ledger.nextWaSub"],
  ["landing.ledger.todayLang", "landing.ledger.todayLangSub"],
  ["landing.ledger.nextLang", "landing.ledger.nextLangSub"],
  ["landing.ledger.todayPilot", "landing.ledger.todayPilotSub"],
  ["landing.ledger.nextPilot", "landing.ledger.nextPilotSub"],
];

const DELETE_KEYS = [
  ...PROMOTE_PAIRS.map(([, sub]) => sub),
  "landing.bodySecondary",
  "landing.ctaFamilySub",
  "landing.ctaMorningSub",
  "landing.callEdge1En",
  "landing.callEdge1Hi",
  "landing.callEdge2En",
  "landing.callEdge2Hi",
  "landing.callEdge3En",
  "landing.callEdge3Hi",
];

const NEW_PAIN_KEYS = {
  "landing.painKam": {
    hi: "कम",
    "en-IN": "Low",
    "hi-Latn": "kam",
    pa: "ਘੱਟ",
    default: "Low",
  },
  "landing.painThoda": {
    hi: "थोड़ा",
    "en-IN": "Medium",
    "hi-Latn": "thoda",
    pa: "ਥੋੜ੍ਹਾ",
    default: "Medium",
  },
  "landing.painBahut": {
    hi: "बहुत",
    "en-IN": "High",
    "hi-Latn": "bahut",
    pa: "ਬਹੁਤ",
    default: "High",
  },
};

const EN_IN_PATCH = {
  "landing.safetyStopLine1": "Stop please, sit down.",
  "landing.safetyStopLine2": "Today's exercise stops here. I'm telling your family.",
  "honest.coach": "Exercise coach, not a doctor.",
  "landing.ledger.todayWa":
    "The message is built and shown in the app (sandbox) until WhatsApp is connected.",
};

const HI_LATN_PATCH = {
  "landing.body":
    "Ghutne ke dard, fracture ya hospital se chutti ke baad: subah ki chhoti call naam lekar namaste karti hai, pehle dard poochti hai, chaar kursi wali kasraton ki har rep zor se ginti hai, aur parivaar ko batati hai aaj kaisa raha.",
  "landing.headline": "Har subah, saath mein ginti karne wali awaaz.",
  "landing.subhead": "Har subah, saath mein ginti.",
  "landing.overline": "ghar par theek ho rahe buzurgon ke liye",
  "landing.callTitle": "Ek call, gyarah minute.",
  "landing.callLead": "Yahan har line asli hai: yahi shabd Sahara bolti hai, isi awaaz mein.",
  "landing.callStep1Title": "Naam lekar namaste",
  "landing.callStep1Note": "Sambodhan parivaar chunta hai: Papa ji, Mummy, Dadi ji.",
  "landing.callStep2Title": "Pehle dard",
  "landing.callStep2Note": "'Bahut' kahen to aaj halki kasrat.",
  "landing.callStep3Title": "Har rep ki ginti",
  "landing.callStep3Note": "Har kasrat ke baad: 'theek laga?'",
  "landing.callStep4Title": "Parivaar ko WhatsApp",
  "landing.callStep4Note": "Aaj: sandesh app mein dikhta hai. Aage: Rohit ke phone par.",
  "landing.callStep4Bubble":
    "Papa ji ne aaj kasrat poori ki. 4 mein se 4. / Dard pehle 'thoda', baad mein 'kam'. / Kal subah 7:30 ke liye haan kaha. / — Sahara (kasrat coach, doctor nahi)",
  "landing.closeTitle": "Kal subah 7:30 se pehle, ek baar aazmaiye.",
  "landing.todayTitle": "Aaj kya chalta hai, aage kya aayega.",
  "landing.market": "Bharat mein lagbhag 3.9 crore buzurg akelen ya sirf jeevansathi ke saath rehte hain.",
  "landing.safetyTitle": "\"Seene mein dard\", aur kasrat wahi ruk jaati hai.",
  "landing.safetyFoot": "Sahara doctor ya ambulance nahi hai. Aapda mein 112 par call karein.",
  "landing.safetyHearQuote": "Nahi… haan, thoda seene mein dard ho raha hai.",
  "landing.safetyHearText":
    "Seene mein dard, saans phoolna, chakkar, girna, tez dard, khoon: 'nahi' ke saath ya adhuri baat mein bhi pakadti hai.",
  "landing.safetyStopLine1": "Ruk jaiye, baith jaiye.",
  "landing.safetyStopLine2": "Aaj ki kasrat yahi band. Main ghar walon ko bata rahi hoon.",
  "landing.safetyStopSent": "✓✓ Rohit ko zaroori WhatsApp bheja gaya",
  "landing.safetyStopText": "Usi pal kasrat band, laal screen par 112 ka button.",
  "landing.safetyAlertPreview":
    "Zaroori — Shyam Sundar Prasad (Papa ji) ke liye Sahara alert / kasrat ke dauraan seene mein dard…",
  "landing.safetyAlertText": "Rohit ko zaroori WhatsApp, pitaji ke apne shabdon ke saath.",
  "landing.safetyReplyChip": "Main abhi call kar raha hoon",
  "landing.safetyReplyText": "Rohit ek tap mein jawab deta hai, aur Papa ji ko dikh jaata hai madad aa rahi hai.",
  "landing.honestToday": "Aaj: browser mein call. Bolkar, button se ya keypad se jawab.",
  "landing.honestNext": "Aage: sadharan phone call, keypad phone par bhi.",
  "landing.ledger.call": "Call",
  "landing.ledger.lang": "Bhasha",
  "landing.ledger.todayCall": "Browser mein call simulator: Hindi awaaz, mic, bade button, keypad.",
  "landing.ledger.nextCall": "Roz subah sadharan phone call (Exotel), keypad phone par bhi.",
  "landing.ledger.todayWa": "Sandesh banta hai aur app mein dikhta hai (sandbox).",
  "landing.ledger.nextWa": "Parivaar ke phone par asli WhatsApp.",
  "landing.ledger.todayLang": "Hindi aur English app, Hinglish baatcheet.",
  "landing.ledger.nextLang": "Marathi, 90 din mein.",
  "landing.ledger.todayPilot": "Abhi koi user ya clinic nahi.",
  "landing.ledger.nextPilot":
    "Ek clinic, discharge sheet par QR code. Parivaar ₹199–299 mahina (abhi jaanchna baaki).",
  "landing.callEdge1": "Chuppi: 8 second baad phir poochti hai, do baar ke baad pyaar se call khatam.",
  "landing.callEdge2": "Theek se na suna: ek baar dohraati hai, phir keypad.",
  "landing.callEdge3": "Mic ki dikkat: bade button aur keypad hamesha.",
  "landing.disclaimer": "Kasrat coach, doctor nahi. Dawa ki salah nahi",
};

const PA_PATCH = {
  "landing.body":
    "ਹੱਡੀ ਟੁੱਟਣ, ਗੋਡੇ ਦੇ ਦਰਦ ਜਾਂ ਹਸਪਤਾਲ ਤੋਂ ਛੁੱਟੀ ਮਿਲਣ ਤੋਂ ਬਾਅਦ: ਸਵੇਰ ਦੀ ਇੱਕ ਛੋਟੀ ਕਾਲ ਜੋ ਤੁਹਾਡੇ ਮਾਤਾ-ਪਿਤਾ ਨੂੰ ਨਾਮ ਨਾਲ ਬੁਲਾਉਂਦੀ ਹੈ, ਪਹਿਲਾਂ ਦਰਦ ਬਾਰੇ ਪੁੱਛਦੀ ਹੈ, ਕੁਰਸੀ ਦੀਆਂ ਚਾਰ ਕਸਰਤਾਂ ਵਿੱਚੋਂ ਹਰ ਇੱਕ ਨੂੰ ਉੱਚੀ ਆਵਾਜ਼ ਵਿੱਚ ਗਿਣਦੀ ਹੈ, ਅਤੇ ਪਰਿਵਾਰ ਨੂੰ ਦੱਸਦੀ ਹੈ ਕਿ ਇਹ ਕਿਵੇਂ ਰਿਹਾ।",
  "landing.headline": "ਹਰ ਸਵੇਰ, ਨਾਲ ਗਿਣਤੀ ਕਰਨ ਵਾਲੀ ਆਵਾਜ਼।",
  "landing.subhead": "ਹਰ ਸਵੇਰ, ਨਾਲ ਗਿਣਤੀ।",
};

const SAFETY_FOOTER = {
  "safety.footerDemo": {
    hi: "जज डेमो डेस्क",
    "en-IN": "Judge demo desk",
    "hi-Latn": "Judge demo desk",
    pa: "ਜੱਜ ਡੈਮੋ ਡੈਸਕ",
    default: "Judge demo desk",
  },
  "safety.footerHome": {
    hi: "होम",
    "en-IN": "Home",
    "hi-Latn": "Home",
    pa: "ਹੋਮ",
    default: "Home",
  },
};

for (const file of locales) {
  const locale = file.replace(/\.json$/, "");
  const p = path.join(dir, file);
  const catalog = JSON.parse(fs.readFileSync(p, "utf8"));

  if (locale === "hi") {
    for (const [primary, sub] of PROMOTE_PAIRS) {
      if (catalog[sub]) catalog[primary] = catalog[sub];
    }
  }

  for (let i = 1; i <= 3; i++) {
    const enK = `landing.callEdge${i}En`;
    const hiK = `landing.callEdge${i}Hi`;
    const outK = `landing.callEdge${i}`;
    if (!catalog[outK]) {
      if (locale === "hi") catalog[outK] = catalog[enK] ?? catalog[hiK];
      else if (locale === "en-IN" || locale === "hi-Latn") catalog[outK] = catalog[hiK] ?? catalog[enK];
      else catalog[outK] = catalog[hiK] ?? catalog[enK];
    }
  }

  for (const k of DELETE_KEYS) {
    delete catalog[k];
  }

  for (const [key, map] of Object.entries(NEW_PAIN_KEYS)) {
    catalog[key] = map[locale] ?? map.default;
  }

  for (const [key, map] of Object.entries(SAFETY_FOOTER)) {
    if (!catalog[key]) catalog[key] = map[locale] ?? map.default;
  }

  if (locale === "en-IN") Object.assign(catalog, EN_IN_PATCH);
  if (locale === "hi-Latn") Object.assign(catalog, HI_LATN_PATCH);
  if (locale === "pa") Object.assign(catalog, PA_PATCH);

  const sorted = Object.fromEntries(Object.keys(catalog).sort().map((k) => [k, catalog[k]]));
  fs.writeFileSync(p, JSON.stringify(sorted, null, 2) + "\n");
}

console.log("p16 i18n migration done for", locales.length, "locales");