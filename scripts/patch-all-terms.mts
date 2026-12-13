#!/usr/bin/env tsx
import fs from "node:fs";
import path from "node:path";
import type { TermsFile } from "../src/lib/content/terms-types.ts";

const ROOT = process.cwd();

function write(locale: string, terms: TermsFile) {
  fs.writeFileSync(path.join(ROOT, `content/${locale}/terms.json`), `${JSON.stringify(terms, null, 2)}\n`);
}

function read(locale: string): TermsFile {
  return JSON.parse(fs.readFileSync(path.join(ROOT, `content/${locale}/terms.json`), "utf8")) as TermsFile;
}

function setCounts(terms: TermsFile, pairs: [string, string][]) {
  terms.countWords = pairs.map(([display, spoken]) => ({ display, spoken }));
}

function setOrdinals(terms: TermsFile, pairs: [string, string][]) {
  terms.ordinals = pairs.map(([display, spoken]) => ({ display, spoken }));
}

// hi-Latn: spoken matches roman display
{
  const t = read("hi-Latn");
  const romanize = () => {
    const walk = (p: { display: string; spoken: string }) => {
      p.spoken = p.display;
    };
    walk(t.greeting);
    walk(t.praise);
    for (const s of Object.values(t.salutations)) walk(s);
    for (const b of Object.values(t.bodyParts)) walk(b);
    for (const ex of Object.values(t.exercises)) {
      walk(ex);
      walk(ex.instruction);
    }
    t.ordinals.forEach(walk);
    t.countWords.forEach(walk);
    for (const k of Object.keys(t.time) as (keyof TermsFile["time"])[]) walk(t.time[k]);
  };
  romanize();
  write("hi-Latn", t);
}

// en-IN
{
  const t = read("en-IN");
  t.greeting = { display: "Good morning", spoken: "Good morning" };
  t.praise = { display: "Well done", spoken: "Well done" };
  setOrdinals(t, [
    ["First", "First"],
    ["Second", "Second"],
    ["Third", "Third"],
    ["Last", "Last"],
  ]);
  setCounts(t, [
    ["One", "One"],
    ["Two", "Two"],
    ["Three", "Three"],
    ["Four", "Four"],
    ["Five", "Five"],
    ["Six", "Six"],
    ["Seven", "Seven"],
    ["Eight", "Eight"],
    ["Nine", "Nine"],
    ["Ten", "Ten"],
    ["Eleven", "Eleven"],
    ["Twelve", "Twelve"],
  ]);
  t.time = {
    tomorrowMorning: { display: "tomorrow morning at half past seven", spoken: "tomorrow morning at half past seven" },
    tomorrow: { display: "tomorrow at noon", spoken: "tomorrow at noon" },
    tomorrowConfirmSuffix: { display: "Shall I call again tomorrow at 7:30?", spoken: "Shall I call again tomorrow at 7:30?" },
    tomorrowYesClause: { display: "We will speak tomorrow at half past seven.", spoken: "We will speak tomorrow at half past seven." },
  };
  t.intents = {
    ...t.intents,
    yes: ["yes", "yeah", "yep", "ok", "okay", "sure", "ready", "fine", "good", "haan", "ji"],
    noStrong: ["no", "nope", "not", "nah", "nahi", "nahin"],
    noWeak: ["na"],
    later: ["later", "not now", "busy", "kal", "baad mein"],
    painLow: ["low", "less", "little", "none", "no pain", "kam", "halka", "theek"],
    painMedium: ["some", "medium", "thoda", "little bit", "kuch"],
    painHigh: ["high", "much", "severe", "bahut", "zyada", "tez"],
    feedbackDiscomfort: ["not ok", "not good", "uncomfortable", "problem", "takleef"],
    feedbackStop: ["stop", "bas", "enough", "ruko", "band"],
    feedbackFine: ["fine", "good", "ok", "no pain", "theek", "accha laga"],
    painWords: ["pain", "dard", "hurt", "takleef"],
    mildQualifiers: ["thoda", "little", "halka", "kam"],
  };
  for (const ex of Object.values(t.exercises)) {
    ex.spoken = ex.display;
    ex.instruction.spoken = ex.instruction.display;
  }
  write("en-IN", t);
}

// Punjabi
{
  const t = read("pa");
  t.greeting = { display: "Sat Sri Akal", spoken: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ" };
  t.praise = { display: "Bahut vadhiya", spoken: "ਬਹੁਤ ਵਧੀਆ" };
  t.bodyParts = {
    knee_pain: { display: "ghutne vich", spoken: "ਘੁੱਟੇ ਵਿੱਚ" },
    hip_fracture: { display: "koole vich", spoken: "ਕੂਲ੍ਹੇ ਵਿੱਚ" },
    back_pain: { display: "kamar vich", spoken: "ਕਮਰ ਵਿੱਚ" },
    hand_fracture: { display: "hath vich", spoken: "ਹੱਥ ਵਿੱਚ" },
    general_strength: { display: "sharir vich", spoken: "ਸਰੀਰ ਵਿੱਚ" },
    general_mobility: { display: "sharir vich", spoken: "ਸਰੀਰ ਵਿੱਚ" },
  };
  setOrdinals(t, [
    ["Pehli", "ਪਹਿਲੀ"],
    ["Doosri", "ਦੂਜੀ"],
    ["Teesri", "ਤੀਜੀ"],
    ["Aakhri", "ਆਖਰੀ"],
  ]);
  setCounts(t, [
    ["Ik", "ਇੱਕ"],
    ["Do", "ਦੋ"],
    ["Teen", "ਤਿਨ"],
    ["Chaar", "ਚਾਰ"],
    ["Paanch", "ਪੰਜ"],
    ["Chhe", "ਛੇ"],
    ["Saat", "ਸੱਤ"],
    ["Aath", "ਅੱਠ"],
    ["Nau", "ਨੌਂ"],
    ["Das", "ਦਸ"],
    ["Gyarha", "ਗਿਆਰਾਂ"],
    ["Baarah", "ਬਾਰਾਂ"],
  ]);
  t.time = {
    tomorrowMorning: { display: "kal sawer saade sat vaje", spoken: "ਕਲ ਸਵੇਰ ਸਾਢੇ ਸੱਤ ਵਜੇ" },
    tomorrow: { display: "kal dopahar", spoken: "ਕਲ ਦੁਪਹਿਰ" },
    tomorrowConfirmSuffix: { display: "kal sawer saade sat vaje phir call karoon?", spoken: "ਕਲ ਸਵੇਰ ਸਾਢੇ ਸੱਤ ਵਜੇ ਫਿਰ ਕਾਲ ਕਰਾਂ?" },
    tomorrowYesClause: { display: "kal saade sat vaje gal karange.", spoken: "ਕਲ ਸਾਢੇ ਸੱਤ ਵਜੇ ਗੱਲ ਕਰਾਂਗੇ।" },
  };
  t.intents = {
    yes: [
      "haan", "han", "haan ji", "haanji", "ji", "theek", "theek hai", "ok", "okay", "yes", "chalo", "sahee",
      "ਹਾਂ", "ਹਾਂ ਜੀ", "ਜੀ", "ਠੀਕ", "ਠੀਕ ਹੈ", "ਚਲੋ", "ਬਿਲਕੁਲ",
    ],
    noStrong: ["nahi", "nahin", "no", "nope", "mat", "ਨਹੀਂ", "ਨਾ", "ਮਤ"],
    noWeak: ["na"],
    later: ["baad vich", "kal", "hunn nahi", "abhi nahi", "busy", "ਬਾਅਦ ਵਿੱਚ", "ਹੁਣ ਨਹੀਂ", "ਅੱਜ ਨਹੀਂ"],
    painLow: ["kam", "kum", "halka", "low", "less", "koi dard nahi", "dard nahi", "theek", "ਘੱਟ", "ਹਲਕਾ", "ਦਰਦ ਨਹੀਂ", "ਠੀਕ"],
    painMedium: ["thoda", "thora", "thodi", "kuch", "medium", "some", "ਥੋੜ੍ਹਾ", "ਥੋੜੀ", "ਕੁਝ"],
    painHigh: ["bahut", "bohot", "zyada", "jyada", "tez", "high", "severe", "ਬਹੁਤ", "ਜ਼ਿਆਦਾ", "ਤੇਜ਼"],
    feedbackDiscomfort: ["theek nahi", "accha nahi", "takleef", "mushkil", "ਠੀਕ ਨਹੀਂ", "ਤਕਲੀਫ਼"],
    feedbackStop: ["bas", "ruko", "stop", "band", "ਬਸ", "ਰੁਕੋ"],
    feedbackFine: ["theek", "theek hai", "koi dard nahi", "accha laga", "ਠੀਕ", "ਦਰਦ ਨਹੀਂ", "ਚੰਗਾ ਲੱਗਾ"],
    painWords: ["dard", "pain", "takleef", "ਦਰਦ", "ਤਕਲੀਫ਼"],
    mildQualifiers: ["thoda", "halka", "kam", "ਥੋੜ੍ਹਾ", "ਹਲਕਾ", "ਘੱਟ"],
  };
  const paEx: Record<string, [string, string, string, string]> = {
    sit_to_stand: ["kursi ton uthna-baithna", "ਕੁਰਸੀ ਤੋਂ ਉਠਣਾ-ਬੈਠਣਾ", "Kursi de kinaire baittho. Hath ghuttne te rakh ke dheere utho.", "ਕੁਰਸੀ ਦੇ ਕਿਨਾਰੇ ਬੈਠੋ। ਹੱਥ ਘੁੱਟੇ ਤੇ ਰੱਖ ਕੇ ਧੀਰੇ ਉਠੋ।"],
    leg_raise: ["baitthe pair chukana", "ਬੈਠੇ ਪੈਰ ਚੁਕਾਉਣਾ", "Seedha baitth ke ik pair agge chukao, phir dooja.", "ਸਿੱਧਾ ਬੈਠ ਕੇ ਇੱਕ ਪੈਰ ਅੱਗੇ ਚੁਕਾਓ, ਫਿਰ ਦੂਜਾ।"],
    ankle_circles: ["gilliyan ghumana", "ਗਿੱਲੀਆਂ ਘੁਮਾਉਣਾ", "Pair thoda chuk ke panje gol gol ghumao.", "ਪੈਰ ਥੋੜਾ ਚੁਕ ਕੇ ਪੰਜੇ ਗੋਲ ਗੋਲ ਘੁਮਾਓ।"],
    chair_balance: ["kursi pakad ke santulan", "ਕੁਰਸੀ ਪਕੜ ਕੇ ਸੰਤੁਲਨ", "Kursi pakad ke khade ho ke ik pair uthao.", "ਕੁਰਸੀ ਪਕੜ ਕੇ ਖਲੋ ਇੱਕ ਪੈਰ ਚੁਕੋ।"],
    ankle_pumps: ["panje upar-neeche", "ਪੰਜੇ ਉੱਪਰ-ਹੇਠਾਂ", "Baitthe panje upar kheencho, phir thalle.", "ਬੈਠੇ ਪੰਜੇ ਉੱਪਰ ਖਿੱਚੋ, ਫਿਰ ਥੱਲੇ।"],
    deep_breathing: ["lambi saans", "ਲੰਬੀ ਸਾਹ", "Aaram naal naak ton saans lao, munh ton dheere chhodo.", "ਆਰਾਮ ਨਾਲ ਨੱਕ ਤੋਂ ਸਾਹ ਲਓ, ਮੂੰਹ ਤੋਂ ਧੀਰੇ ਛੱਡੋ।"],
    shoulder_rolls: ["kandhe ghumana", "ਕੰਧੇ ਘੁਮਾਉਣਾ", "Kandhe peeche val gol gol ghumao.", "ਕੰਧੇ ਪਿਛੇ ਵਲ ਗੋਲ ਗੋਲ ਘੁਮਾਓ।"],
    neck_turns: ["gardan dheere ghumana", "ਗਰਦਨ ਧੀਰੇ ਘੁਮਾਉਣਾ", "Sir dheere dayein baen ghumao.", "ਸਿਰ ਧੀਰੇ ਦਾਏਂ ਬਾਏਂ ਘੁਮਾਓ।"],
  };
  for (const [id, [d, s, idisp, ispk]] of Object.entries(paEx)) {
    if (t.exercises[id]) {
      t.exercises[id].display = d;
      t.exercises[id].spoken = s;
      t.exercises[id].instruction = { display: idisp, spoken: ispk };
    }
  }
  write("pa", t);
}

// Bengali
{
  const t = read("bn");
  t.greeting = { display: "Nomoshkar", spoken: "নমস্কার" };
  t.praise = { display: "Khub bhalo", spoken: "খুব ভালো" };
  t.bodyParts = {
    knee_pain: { display: "ghutur moddhe", spoken: "ঘুটুর মধ্যে" },
    hip_fracture: { display: "kule moddhe", spoken: "কুলের মধ্যে" },
    back_pain: { display: "komorer moddhe", spoken: "কোমরের মধ্যে" },
    hand_fracture: { display: "hather moddhe", spoken: "হাতের মধ্যে" },
    general_strength: { display: "shorire", spoken: "শরীরে" },
    general_mobility: { display: "shorire", spoken: "শরীরে" },
  };
  setOrdinals(t, [["Prothom", "প্রথম"], ["Dwitiyo", "দ্বিতীয়"], ["Tritiyo", "তৃতীয়"], ["Shesh", "শেষ"]]);
  setCounts(t, [
    ["Ek", "এক"], ["Dui", "দুই"], ["Teen", "তিন"], ["Char", "চার"], ["Paanch", "পাঁচ"], ["Chhoy", "ছয়"],
    ["Saat", "সাত"], ["Aat", "আট"], ["Noy", "নয়"], ["Dash", "দশ"], ["Egara", "এগারো"], ["Baro", "বারো"],
  ]);
  t.time = {
    tomorrowMorning: { display: "kal shokal saade saat te", spoken: "কাল সকাল সাড়ে সাতটায়" },
    tomorrow: { display: "kal dupur", spoken: "কাল দুপুর" },
    tomorrowConfirmSuffix: { display: "kal shokal saade saat te abar call korbo?", spoken: "কাল সকাল সাড়ে সাতটায় আবার কল করব?" },
    tomorrowYesClause: { display: "kal saade saat te kotha bolbo.", spoken: "কাল সাড়ে সাতটায় কথা বলব।" },
  };
  t.intents = {
    yes: ["haan", "hyan", "ha", "ji", "theek", "ok", "hmm", "হ্যাঁ", "হ্যাঁ জি", "জি", "ঠিক", "ঠিক আছে"],
    noStrong: ["na", "nahi", "nahin", "no", "না", "নাহি", "মত"],
    noWeak: ["na"],
    later: ["pore", "kal", "ektu pore", "আজ নয়", "পরে", "কাল"],
    painLow: ["kom", "halka", "onek kom", "dard nei", "কম", "হালকা", "দরদ নেই", "ঠিক"],
    painMedium: ["ektu", "kichhu", "thoda", "একটু", "কিছু"],
    painHigh: ["khub", "onek", "beshi", "tez", "খুব", "বেশি", "তীব্র"],
    feedbackDiscomfort: ["theek na", "bhalo lageni", "takleef", "ঠিক নয়", "তকলিফ"],
    feedbackStop: ["bas", "thamo", "stop", "বাস", "থামো"],
    feedbackFine: ["theek", "bhalo", "dard nei", "ঠিক", "ভালো", "দরদ নেই"],
    painWords: ["dard", "byatha", "takleef", "দরদ", "ব্যথা"],
    mildQualifiers: ["ektu", "halka", "kom", "একটু", "হালকা"],
  };
  write("bn", t);
}

// Tamil
{
  const t = read("ta");
  t.greeting = { display: "Vanakkam", spoken: "வணக்கம்" };
  t.praise = { display: "Romba nalla", spoken: "ரொம்ப நல்லா" };
  t.bodyParts = {
    knee_pain: { display: "mutti la", spoken: "முழங்காலில்" },
    hip_fracture: { display: "mudi la", spoken: "இடுப்பில்" },
    back_pain: { display: "muthu la", spoken: "முதுகில்" },
    hand_fracture: { display: "kai la", spoken: "கையில்" },
    general_strength: { display: "udala la", spoken: "உடலில்" },
    general_mobility: { display: "udala la", spoken: "உடலில்" },
  };
  setOrdinals(t, [["Muthal", "முதல்"], ["Irandaam", "இரண்டாம்"], ["Moondraam", "மூன்றாம்"], ["Kadaisi", "கடைசி"]]);
  setCounts(t, [
    ["Onnu", "ஒன்று"], ["Rendu", "இரண்டு"], ["Moonu", "மூன்று"], ["Naalu", "நான்கு"], ["Anju", "ஐந்து"], ["Aaru", "ஆறு"],
    ["Eelu", "ஏழு"], ["Ettu", "எட்டு"], ["Onbadu", "ஒன்பது"], ["Pathu", "பத்து"], ["Pathinonnu", "பத்தினொன்று"], ["Pathirandu", "பனிரண்டு"],
  ]);
  t.time = {
    tomorrowMorning: { display: "naalaiku kaalai elu mani", spoken: "நாளைக்கு காலை ஏழு மணி" },
    tomorrow: { display: "naalaiku madhiyam", spoken: "நாளைக்கு மதியம்" },
    tomorrowConfirmSuffix: { display: "naalaiku kaalai call pannalama?", spoken: "நாளைக்கு காலை கால் பண்ணலாமா?" },
    tomorrowYesClause: { display: "naalaiku pesuvom.", spoken: "நாளைக்கு பேசுவோம்." },
  };
  t.intents = {
    yes: ["aama", "amam", "seri", "ok", "sari", "haan", "ஆமா", "ஆமாம்", "சரி"],
    noStrong: ["illa", "illai", "no", "வேண்டாம்", "இல்லை"],
    noWeak: ["na"],
    later: ["appuram", "naalai", "பிறகு", "நாளைக்கு"],
    painLow: ["konnjam", "kammi", "vali illa", "seri", "கொஞ்சம்", "குறைவு", "வலி இல்லை"],
    painMedium: ["konnjam", "konjam", "கொஞ்சம்"],
    painHigh: ["romba", "athigam", "அதிகம்", "ரொம்ப"],
    feedbackDiscomfort: ["seri illa", "nalla illa", "சரி இல்லை"],
    feedbackStop: ["stop", "niruthu", "போதும்", "நிறுத்து"],
    feedbackFine: ["nalla", "seri", "vali illa", "நல்லா", "சரி"],
    painWords: ["vali", "vedana", "வலி"],
    mildQualifiers: ["konnjam", "kammi", "கொஞ்சம்"],
  };
  write("ta", t);
}

// Urdu
{
  const t = read("ur");
  t.greeting = { display: "Assalam o Alaikum", spoken: "السلام علیکم" };
  t.praise = { display: "Bahut achha", spoken: "بہت اچھا" };
  t.bodyParts = {
    knee_pain: { display: "ghutne mein", spoken: "گھٹنے میں" },
    hip_fracture: { display: "koolhe mein", spoken: "کولہے میں" },
    back_pain: { display: "kamar mein", spoken: "کمر میں" },
    hand_fracture: { display: "haath mein", spoken: "ہاتھ میں" },
    general_strength: { display: "jism mein", spoken: "جسم میں" },
    general_mobility: { display: "jism mein", spoken: "جسم میں" },
  };
  setOrdinals(t, [["Pehli", "پہلی"], ["Doosri", "دوسری"], ["Teesri", "تیسری"], ["Aakhri", "آخری"]]);
  setCounts(t, [
    ["Ek", "ایک"], ["Do", "دو"], ["Teen", "تین"], ["Chaar", "چار"], ["Paanch", "پانچ"], ["Chhe", "چھے"],
    ["Saat", "سات"], ["Aath", "آٹھ"], ["Nau", "نو"], ["Das", "دس"], ["Gyarah", "گیارہ"], ["Barah", "بارہ"],
  ]);
  t.time = {
    tomorrowMorning: { display: "kal subah saadhe saat baje", spoken: "کل صبح ساڑھے سات بجے" },
    tomorrow: { display: "kal dopahar", spoken: "کل دوپہر" },
    tomorrowConfirmSuffix: { display: "kal subah phir call karoon?", spoken: "کل صبح پھر کال کروں؟" },
    tomorrowYesClause: { display: "kal saadhe saat par baat karenge.", spoken: "کل ساڑھے سات پر بات کریں گے۔" },
  };
  t.intents = {
    yes: ["haan", "han", "ji", "theek", "ok", "bilkul", "ہاں", "جی", "ٹھیک", "ٹھیک ہے"],
    noStrong: ["nahi", "nahin", "no", "mat", "نہیں", "مت"],
    noWeak: ["na"],
    later: ["baad mein", "kal", "abhi nahi", "بعد میں", "کل", "ابھی نہیں"],
    painLow: ["kam", "halka", "dard nahi", "theek", "کم", "ہلکا", "درد نہیں"],
    painMedium: ["thoda", "thora", "kuch", "تھوڑا", "کچھ"],
    painHigh: ["bahut", "zyada", "tez", "بہت", "زیادہ", "تیز"],
    feedbackDiscomfort: ["theek nahi", "achha nahi", "takleef", "ٹھیک نہیں", "تکلیف"],
    feedbackStop: ["bas", "ruko", "stop", "بس", "رکو"],
    feedbackFine: ["theek", "achha", "dard nahi", "ٹھیک", "اچھا"],
    painWords: ["dard", "takleef", "درد", "تکلیف"],
    mildQualifiers: ["thoda", "halka", "kam", "تھوڑا", "ہلکا"],
  };
  write("ur", t);
}

// mr uses Devanagari like hi — keep Hindi counts but Marathi flavor greeting
{
  const t = read("mr");
  t.greeting = { display: "Namaskar", spoken: "नमस्कार" };
  t.praise = { display: "Khup chhan", spoken: "खूप छान" };
  write("mr", t);
}

// Shared patch for te gu kn ml or as — counts + intents + greeting (spoken native)
const regional: Record<
  string,
  { greet: [string, string]; praise: [string, string]; counts: [string, string][]; yes: string[]; painM: string[]; painH: string[] }
> = {
  te: {
    greet: ["Namaskaram", "నమస్కారం"],
    praise: ["Chala bagundi", "చాలా బాగుంది"],
    counts: [["Okati", "ఒకటి"], ["Rendu", "రెండు"], ["Moodu", "మూడు"], ["Naalu", "నాలుగు"], ["Aidu", "ఐదు"], ["Aaru", "ఆరు"], ["EDu", "ఏడు"], ["Enimidi", "ఎనిమిది"], ["Tommidi", "తొమ్మిది"], ["Padi", "పది"], ["Pannadi", "పదకొండు"], ["Pannidi", "పన్నెండు"]],
    yes: ["avunu", "haan", "sare", "ok", "అవును", "సరే"],
    painM: ["koncham", "కొంచం"],
    painH: ["chala", "చాలా"],
  },
  gu: {
    greet: ["Namaste", "નમસ્તે"],
    praise: ["Ghanu saru", "ઘણું સરુ"],
    counts: [["Ek", "એક"], ["Be", "બે"], ["Tran", "ત્રણ"], ["Char", "ચાર"], ["Paanch", "પાંચ"], ["Chha", "છ"], ["Saat", "સાત"], ["Aath", "આઠ"], ["Nav", "નવ"], ["Das", "દસ"], ["Agyar", "અગિયાર"], ["Bar", "બાર"]],
    yes: ["ha", "haan", "ji", "theek", "હા", "હાં", "ઠીક"],
    painM: ["thodu", "થોડું"],
    painH: ["ghano", "ઘણું"],
  },
  kn: {
    greet: ["Namaskara", "ನಮಸ್ಕಾರ"],
    praise: ["Tumba chennagi", "ತುಂಬ ಚೆನ್ನಾಗಿ"],
    counts: [["Ondu", "ಒಂದು"], ["Eru", "ಎರಡು"], ["Mooru", "ಮೂರು"], ["Naalku", "ನಾಲ್ಕು"], ["Aidu", "ಐದು"], ["Aaru", "ಆರು"], ["ELu", "ಏಳು"], ["Entu", "ಎಂಟು"], ["Ombattu", "ಒಂಬತ್ತು"], ["Hattu", "ಹತ್ತು"], ["Hannondu", "ಹನ್ನೊಂದು"], ["Hanneradu", "ಹನ್ನೆರಡು"]],
    yes: ["howdu", "haan", "sari", "ಹೌದು", "ಸರಿ"],
    painM: ["swalpa", "ಸ್ವಲ್ಪ"],
    painH: ["thumba", "ತುಂಬ"],
  },
  ml: {
    greet: ["Namaskaram", "നമസ്കാരം"],
    praise: ["Valare nannai", "വളരെ നന്നായി"],
    counts: [["Onnu", "ഒന്ന്"], ["Randu", "രണ്ട്"], ["Moonnu", "മൂന്ന്"], ["Naalu", "നാല്"], ["Anju", "അഞ്ച്"], ["Aaru", "ആറ്"], ["Ezhu", "ഏഴ്"], ["Ettu", "എട്ട്"], ["Onpathu", "ഒമ്പത്"], ["Pathu", "പത്ത്"], ["Pathinonnu", "പതിനൊന്ന്"], ["Pathinrandu", "പന്ത്രണ്ട്"]],
    yes: ["athe", "sheri", "ഉണ്ട്", "ശരി"],
    painM: ["kurachu", "കുറച്ച്"],
    painH: ["valare", "വളരെ"],
  },
  or: {
    greet: ["Namaskar", "ନମସ୍କାର"],
    praise: ["Bahut bhala", "ବହୁତ ଭଲ"],
    counts: [["Eka", "ଏକ"], ["Dui", "ଦୁଇ"], ["Tini", "ତିନି"], ["Chari", "ଚାରି"], ["Pancha", "ପାଞ୍ଚ"], ["Chha", "ଛ"], ["Sata", "ସାତ"], ["Atha", "ଆଠ"], ["Naba", "ନଅ"], ["Dasa", "ଦଶ"], ["Egara", "ଏଗାର"], ["Bara", "ବାର"],
    ],
    yes: ["haan", "ha", "thik", "ହଁ", "ଠିକ"],
    painM: ["thoda", "ଥୋଡ଼ା"],
    painH: ["bahut", "ବହୁତ"],
  },
  as: {
    greet: ["Nomoskar", "নমস্কাৰ"],
    praise: ["Bhal bhal", "ভাল ভাল"],
    counts: [["Ek", "এক"], ["Dui", "দুই"], ["Tin", "তিন"], ["Chari", "চাৰি"], ["Pas", "পাঁচ"], ["Choy", "ছয়"], ["Xat", "সাত"], ["Aath", "আঠ"], ["Noy", "নয়"], ["Doh", "দহ"], ["Egara", "এগাৰ"], ["Baro", "বাৰ"],
    ],
    yes: ["hoi", "haan", "thik", "হয়", "ঠিক"],
    painM: ["kisu", "কিছু"],
    painH: ["bahut", "বহুত"],
  },
};

for (const [loc, row] of Object.entries(regional)) {
  const t = read(loc);
  t.greeting = { display: row.greet[0], spoken: row.greet[1] };
  t.praise = { display: row.praise[0], spoken: row.praise[1] };
  setCounts(t, row.counts);
  setOrdinals(t, [
    ["Pehli", t.ordinals[0]?.spoken ?? "१"],
    ["Doosri", t.ordinals[1]?.spoken ?? "२"],
    ["Teesri", t.ordinals[2]?.spoken ?? "३"],
    ["Aakhri", t.ordinals[3]?.spoken ?? "४"],
  ]);
  t.intents = {
    ...t.intents,
    yes: [...row.yes, ...t.intents.yes],
    painMedium: [...row.painM, ...t.intents.painMedium],
    painHigh: [...row.painH, ...t.intents.painHigh],
  };
  write(loc, t);
}

console.log("patched all locale terms");