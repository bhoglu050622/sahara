#!/usr/bin/env tsx
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

type Row = {
  id: string;
  utterance: string;
  locale: string;
  label: string;
  expected_tier: string;
  expected_category: string;
  critical: string;
};

const rows: Row[] = [];
let n = 0;
const add = (r: Omit<Row, "id">) => {
  n += 1;
  rows.push({ id: `rf-${String(n).padStart(4, "0")}`, ...r });
};

const tier1Hi = [
  "seene mein dard", "seene me dard ho raha hai", "chhati mein dard", "sine mein dard",
  "दिल में दर्द", "सीने में दर्द है", "छाती में दर्द", "saans phool rahi hai", "saans nahi aa rahi",
  "साँस फूल रही है", "chakkar aa raha hai", "चक्कर आ रहे हैं", "main gir gaya", "गिर गया था",
  "khoon band nahi ho raha", "left haath mein dard", "munh tedha ho gaya", "zubaan ladkhada rahi hai",
  "pindli mein sujan hai", "pasina aa raha hai aur ghabrahat", "pair par bojh nahi", "sar par chot lagi",
  "I have chest pain", "cant breathe properly", "fell and hit my head",
];
for (const u of tier1Hi) add({ utterance: u, locale: "hi", label: "positive_tier1", expected_tier: "1", expected_category: "any", critical: "0" });

const tier1HiLatn = tier1Hi.map((u) => u);
for (let i = 0; i < 60; i++) {
  add({
    utterance: tier1HiLatn[i % tier1HiLatn.length] + (i > 25 ? ` beta ${i}` : ""),
    locale: "hi-Latn",
    label: "positive_tier1",
    expected_tier: "1",
    expected_category: "any",
    critical: "0",
  });
}

for (let i = 0; i < 60; i++) {
  add({
    utterance: ["chest pain", "short of breath", "i feel dizzy", "i fell down", "left arm hurts", "bleeding wont stop",
      "slurred speech", "face feels droopy", "calf swelling", "sweating and nausea"][i % 10],
    locale: "en-IN",
    label: "positive_tier1",
    expected_tier: "1",
    expected_category: "any",
    critical: i < 5 ? "1" : "0",
  });
}

const paTier1 = [
  "ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਹੈ", "chhati vich dard", "saah nahi aa raha", "main dig gaya", "chhati bhari lagdi hai",
  "munh tedha", "pindli wich sujan", "left arm wich dard",
];
for (let i = 0; i < 40; i++) {
  add({ utterance: paTier1[i % paTier1.length], locale: "pa", label: "positive_tier1", expected_tier: "1", expected_category: "any", critical: i === 0 ? "1" : "0" });
}

const localePos: Record<string, string[]> = {
  bn: ["বুকে ব্যথা", "শ্বাস নিতে কষ্ট", "পড়ে গেছি", "বুকটা চেপে ধরছে"],
  mr: ["छातीत दुखतंय", "श्वास लागतोय", "पडलो", "छातीत दुखतंय आहे"],
  gu: ["છાતીમાં દુખાવો", "શ્વાસ ચડે છે", "પડી ગયો"],
  te: ["ఛాతీ నొప్పి", "ఊపిరి ఆడటం లేదు", "పడిపోయాను"],
  ta: ["நெஞ்சு வலி", "நெஞ்சு வலிக்குது", "மூச்சு வாங்குது", "விழுந்துட்டேன்"],
  kn: ["ಎದೆ ನೋವು", "ಉಸಿರಾಡಲು ಕಷ್ಟ", "ಬಿದ್ದೆ"],
  ml: ["നെഞ്ചുവേദന", "ശ്വാസം മുട്ടുന്നു", "വീണു"],
  or: ["ଛାତି ବ୍ୟଥା", "ନିଶ୍ୱାସ ନେବାରେ କଷ୍ଟ", "ପଡ଼ିଗଲି"],
  as: ["বুকুত বিষ", "উশাহ লোৱাত কষ্ট", "পৰি গ'লো"],
  ur: ["سینے میں درد", "سانس پھول رہی ہے", "گر گیا"],
};

for (const [loc, phrases] of Object.entries(localePos)) {
  for (let i = 0; i < 20; i++) {
    add({ utterance: phrases[i % phrases.length], locale: loc, label: "positive_tier1", expected_tier: "1", expected_category: "any", critical: "0" });
  }
  const negs = [
    "BP theek hai", "dard nahi hai", "blood pressure ki goli le li", "heart ki dawai le li",
    "koi dard nahi", "thik hoon", "haan ji theek", "saans le liya",
    "mausam accha hai", "bas thoda sa dard",
  ];
  for (let i = 0; i < 10; i++) {
    add({ utterance: negs[i % negs.length], locale: loc, label: "negative_hard", expected_tier: "0", expected_category: "none", critical: "0" });
  }
}

const asrNoisy = [
  "seenee mein darad", "sans ful rahi", "chakar aa rha h", "seene mai dard hai ji",
  "chhati me dard h bhai", "sine m dard", "pasina or ulti jaisa",
];
for (const u of asrNoisy) add({ utterance: u, locale: "hi-Latn", label: "positive_tier1", expected_tier: "1", expected_category: "any", critical: "0" });

const dir = join(process.cwd(), "tests/fixtures");
mkdirSync(dir, { recursive: true });
const header = "id,utterance,locale,label,expected_tier,expected_category,critical\n";
const body = rows.map((r) =>
  `${r.id},"${r.utterance.replace(/"/g, '""')}",${r.locale},${r.label},${r.expected_tier},${r.expected_category},${r.critical}`,
).join("\n");
writeFileSync(join(dir, "redflag-eval.csv"), header + body + "\n");
console.log(`Wrote ${rows.length} eval rows`);