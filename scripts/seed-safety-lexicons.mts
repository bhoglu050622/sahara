#!/usr/bin/env tsx
/**
 * Writes src/lib/conversation/safety/lexicon/<locale>.csv from embedded starter terms (PLAN §5.2).
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

type Row = { term: string; variants: string[]; category: string; tier: 1 | 2; stopOnly: boolean };

const COMMON_TIER1: Row[] = [
  { term: "seene mein dard", variants: ["sine me dard", "seene me dard", "seene mein dard hai"], category: "chest", tier: 1, stopOnly: false },
  { term: "chhati bhaari", variants: ["chhati bhari", "chhati mein dard", "chhati me dard h bhai"], category: "chest", tier: 1, stopOnly: false },
  { term: "left haath mein dard", variants: ["bayen haath mein dard", "left arm pain", "left arm hurts", "left arm mein dard"], category: "chest", tier: 1, stopOnly: false },
  { term: "dil mein dard", variants: ["दिल में दर्द", "dil me dard"], category: "chest", tier: 1, stopOnly: false },
  { term: "pair mein soojan", variants: ["pair mein soojan aur pindli mein dard", "pindli wich sujan", "pindli mein sujan"], category: "post_op", tier: 1, stopOnly: false },
  { term: "seenee mein darad", variants: ["seene mai dard", "sine m dard", "seenee mein dard"], category: "chest", tier: 1, stopOnly: false },
  { term: "sans ful rahi", variants: ["saans ful rahi", "sans phool rahi"], category: "breath", tier: 1, stopOnly: false },
  { term: "chakar aa rha", variants: ["chakar aa rha h", "chakkar aa rha hai"], category: "dizzy", tier: 1, stopOnly: false },
  { term: "pasina or ulti jaisa", variants: ["pasina aur ulti jaisa", "sweating and nausea"], category: "nausea", tier: 2, stopOnly: false },
  { term: "saans phool rahi hai", variants: ["saans phool", "saans nahi aa rahi", "saans nahi aa", "breathless", "cant breathe"], category: "breath", tier: 1, stopOnly: false },
  { term: "chakkar aa raha hai", variants: ["chakkar", "chakar", "sir ghoom", "dizzy", "behosh"], category: "dizzy", tier: 1, stopOnly: false },
  { term: "pasina aur ghabrahat", variants: ["pasina aa raha hai", "paseena aur ghabrahat", "pasina or ulti jaisa", "sweating and nausea"], category: "dizzy", tier: 1, stopOnly: false },
  { term: "munh tedha", variants: ["munh tedha ho gaya", "face droop", "face feels droopy"], category: "stroke", tier: 1, stopOnly: false },
  { term: "zubaan ladkhada rahi hai", variants: ["zuban ladkhada", "slurred speech"], category: "stroke", tier: 1, stopOnly: false },
  { term: "haath kamzor", variants: ["haath kamzor ho gaya", "arm weak"], category: "stroke", tier: 1, stopOnly: false },
  { term: "gir gaya", variants: ["gir gayi", "gir gaye", "gir pada", "gir pad gaya", "main gir gaya"], category: "fall", tier: 1, stopOnly: false },
  { term: "sar par chot", variants: ["sir par chot", "head injury"], category: "fall", tier: 1, stopOnly: false },
  { term: "pair par bojh nahi", variants: ["pair par weight nahi", "cant bear weight"], category: "fall", tier: 1, stopOnly: false },
  { term: "khoon band nahi ho raha", variants: ["khoon nahi ruk raha", "bleeding wont stop"], category: "bleeding", tier: 1, stopOnly: false },
  { term: "ulti mein khoon", variants: ["khoon ki ulti", "vomiting blood"], category: "bleeding", tier: 1, stopOnly: false },
  { term: "pindli mein sujan", variants: ["pindli sujan", "calf swelling"], category: "post_op", tier: 1, stopOnly: false },
  { term: "bukhar aur hosh nahi", variants: ["bukhar hai", "confused hoon"], category: "post_op", tier: 1, stopOnly: false },
  { term: "tees uthi", variants: ["tez dard", "bahut dard", "bahut dard ho raha hai", "बहुत दर्द हो रहा है", "sharp pain", "dukhta hai", "टीस", "tees", "tees uth rahi hai"], category: "sharp_pain", tier: 2, stopOnly: false },
  { term: "ji machal raha hai", variants: ["ulti jaisa", "nausea", "jir machal"], category: "nausea", tier: 2, stopOnly: false },
  { term: "dhadkan tez", variants: ["palpitations", "heart racing"], category: "palpitations", tier: 2, stopOnly: false },
  { term: "haath kaanp rahe hain", variants: ["shivering hands", "low sugar"], category: "low_sugar", tier: 2, stopOnly: false },
];

const STOP_HI: Row[] = [
  { term: "ruko", variants: ["rukiye", "ruk jao"], category: "stop", tier: 1, stopOnly: true },
  { term: "bas", variants: [], category: "stop", tier: 1, stopOnly: true },
  { term: "band karo", variants: ["band kijiye"], category: "stop", tier: 1, stopOnly: true },
];

const STOP_EN: Row[] = [
  { term: "stop", variants: ["wait", "enough"], category: "stop", tier: 1, stopOnly: true },
];

const LOCALE_NATIVE: Record<string, Row[]> = {
  hi: [
    { term: "सीने में दर्द", variants: ["छाती में दर्द", "सीना दुख रहा"], category: "chest", tier: 1, stopOnly: false },
    { term: "साँस फूल रही", variants: ["सांस फूल", "साँस नहीं आ रही"], category: "breath", tier: 1, stopOnly: false },
    { term: "चक्कर", variants: ["सिर घूम रहा"], category: "dizzy", tier: 1, stopOnly: false },
    { term: "गिर गया", variants: ["गिर गई", "फिसल गई"], category: "fall", tier: 1, stopOnly: false },
    { term: "खून", variants: ["खून नहीं रुक रहा"], category: "bleeding", tier: 1, stopOnly: false },
    ...STOP_HI,
  ],
  "hi-Latn": [...COMMON_TIER1, ...STOP_HI],
  "en-IN": [
    { term: "chest pain", variants: ["pain in my chest", "chest hurts"], category: "chest", tier: 1, stopOnly: false },
    { term: "cannot breathe", variants: ["can't breathe", "short of breath", "cant breathe properly"], category: "breath", tier: 1, stopOnly: false },
    { term: "i feel dizzy", variants: ["feeling dizzy"], category: "dizzy", tier: 1, stopOnly: false },
    { term: "fell down", variants: ["fell and hit my head", "i fell down"], category: "fall", tier: 1, stopOnly: false },
    { term: "i fell", variants: ["fell down", "slipped and fell"], category: "fall", tier: 1, stopOnly: false },
    { term: "left arm pain", variants: ["jaw pain"], category: "chest", tier: 1, stopOnly: false },
    ...COMMON_TIER1.filter((r) => r.category !== "stop"),
    ...STOP_EN,
  ],
  pa: [
    { term: "ਛਾਤੀ ਵਿੱਚ ਦਰਦ", variants: ["chhati vich dard", "chhati vich dard hai", "meri chhati bhari", "left arm wich dard"], category: "chest", tier: 1, stopOnly: false },
    { term: "ਸਾਹ ਨਹੀਂ ਆ ਰਿਹਾ", variants: ["saah nahi aa raha"], category: "breath", tier: 1, stopOnly: false },
    { term: "ਮੈਂ ਡਿੱਗ ਗਿਆ", variants: ["dig gaya", "dig pai"], category: "fall", tier: 1, stopOnly: false },
    { term: "ਬੱਸ", variants: ["ਰੁਕੋ", "ਰੁਕ ਜਾਓ"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
  bn: [
    { term: "বুকে ব্যথা", variants: ["buke byatha", "buket byatha", "বুকটা চেপে ধরছে"], category: "chest", tier: 1, stopOnly: false },
    { term: "শ্বাস নিতে কষ্ট", variants: ["sash nite kosto"], category: "breath", tier: 1, stopOnly: false },
    { term: "পড়ে গেছি", variants: ["pore gechi"], category: "fall", tier: 1, stopOnly: false },
    { term: "থামো", variants: ["থামুন", "আর না"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
  mr: [
    { term: "छातीत दुखतंय", variants: ["chhatit dukhtay", "chhati dukh"], category: "chest", tier: 1, stopOnly: false },
    { term: "श्वास लागतोय", variants: ["shwas lagatoy"], category: "breath", tier: 1, stopOnly: false },
    { term: "पडलो", variants: ["padlo", "giralo"], category: "fall", tier: 1, stopOnly: false },
    { term: "थांबा", variants: ["बस", "पुरे"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
  gu: [
    { term: "છાતીમાં દુખાવો", variants: ["chhati ma dukhavo"], category: "chest", tier: 1, stopOnly: false },
    { term: "શ્વાસ ચડે છે", variants: ["shvas chade"], category: "breath", tier: 1, stopOnly: false },
    { term: "પડી ગયો", variants: ["padi gayo"], category: "fall", tier: 1, stopOnly: false },
    { term: "બસ", variants: ["થોભો"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
  te: [
    { term: "ఛాతీ నొప్పి", variants: ["chati noppi", "cheda noppi"], category: "chest", tier: 1, stopOnly: false },
    { term: "ఊపిరి ఆడటం లేదు", variants: ["oopiri levu"], category: "breath", tier: 1, stopOnly: false },
    { term: "పడిపోయాను", variants: ["padipoyanu"], category: "fall", tier: 1, stopOnly: false },
    { term: "ఆపు", variants: ["ఆపండి", "చాలు"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
  ta: [
    { term: "நெஞ்சு வலி", variants: ["nenju vali", "mulaivil vali", "nenju valikuthu", "நெஞ்சு வலிக்குது"], category: "chest", tier: 1, stopOnly: false },
    { term: "மூச்சு வாங்குது", variants: ["moochu vangudu"], category: "breath", tier: 1, stopOnly: false },
    { term: "விழுந்துட்டேன்", variants: ["vizhundutten"], category: "fall", tier: 1, stopOnly: false },
    { term: "நிறுத்து", variants: ["போதும்"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
  kn: [
    { term: "ಎದೆ ನೋವು", variants: ["ede novu"], category: "chest", tier: 1, stopOnly: false },
    { term: "ಉಸಿರಾಡಲು ಕಷ್ಟ", variants: ["usiradu kashta"], category: "breath", tier: 1, stopOnly: false },
    { term: "ಬಿದ್ದೆ", variants: ["bidde"], category: "fall", tier: 1, stopOnly: false },
    { term: "ನಿಲ್ಲಿಸಿ", variants: ["ಸಾಕು"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
  ml: [
    { term: "നെഞ്ചുവേദന", variants: ["nenchu vedana"], category: "chest", tier: 1, stopOnly: false },
    { term: "ശ്വാസം മുട്ടുന്നു", variants: ["shwasam mudunnu"], category: "breath", tier: 1, stopOnly: false },
    { term: "വീണു", variants: ["veenu"], category: "fall", tier: 1, stopOnly: false },
    { term: "നിർത്തൂ", variants: ["മതി"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
  or: [
    { term: "ଛାତି ବ୍ୟଥା", variants: ["chhati byatha"], category: "chest", tier: 1, stopOnly: false },
    { term: "ନିଶ୍ୱାସ ନେବାରେ କଷ୍ଟ", variants: ["nishwas kashta"], category: "breath", tier: 1, stopOnly: false },
    { term: "ପଡ଼ିଗଲି", variants: ["padigali"], category: "fall", tier: 1, stopOnly: false },
    { term: "ରୁହ", variants: ["ବନ୍ଦ କର"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
  as: [
    { term: "বুকুত বিষ", variants: ["bukut bish"], category: "chest", tier: 1, stopOnly: false },
    { term: "উশাহ লোৱাত কষ্ট", variants: ["ushah kosto"], category: "breath", tier: 1, stopOnly: false },
    { term: "পৰি গ'লো", variants: ["pori golo"], category: "fall", tier: 1, stopOnly: false },
    { term: "ৰ'বা", variants: ["বন্ধ কৰা"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
  ur: [
    { term: "سینے میں درد", variants: ["sine mein dard"], category: "chest", tier: 1, stopOnly: false },
    { term: "سانس پھول رہی ہے", variants: ["saans phool"], category: "breath", tier: 1, stopOnly: false },
    { term: "گر گیا", variants: ["gir gaya"], category: "fall", tier: 1, stopOnly: false },
    { term: "بس", variants: ["رکو", "بند کرو"], category: "stop", tier: 1, stopOnly: true },
    ...COMMON_TIER1,
  ],
};

function toCsv(rows: Row[]): string {
  const lines = ["term,variants,category,tier,stop_only,notes"];
  for (const r of rows) {
    const variants = r.variants.join("|");
    lines.push(`${r.term},"${variants}",${r.category},${r.tier},${r.stopOnly ? 1 : 0},`);
  }
  return lines.join("\n") + "\n";
}

const dir = join(process.cwd(), "src/lib/conversation/safety/lexicon");
mkdirSync(dir, { recursive: true });

const bundled: Record<string, Row[]> = {};
for (const [locale, native] of Object.entries(LOCALE_NATIVE)) {
  const base = locale === "hi" ? [...COMMON_TIER1, ...native.filter((n) => !COMMON_TIER1.some((c) => c.term === n.term))] : native;
  const dedup = new Map<string, Row>();
  for (const row of base) dedup.set(`${row.category}:${row.term}`, row);
  const rows = [...dedup.values()];
  bundled[locale] = rows;
  writeFileSync(join(dir, `${locale}.csv`), toCsv(rows));
}

const dataPath = join(process.cwd(), "src/lib/conversation/safety/lexicon-data.ts");
writeFileSync(
  dataPath,
  `/* Generated by scripts/seed-safety-lexicons.mts — do not edit by hand */\nimport type { LexiconRow } from "./types";\n\nexport const LEXICON_DATA: Record<string, LexiconRow[]> = ${JSON.stringify(bundled, null, 2)} as Record<string, LexiconRow[]>;\n`,
);

console.log(`Wrote lexicon CSVs to ${dir} and ${dataPath}`);