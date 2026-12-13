import type { Locale } from "@/lib/content/locales";
import type { RedFlagCategory } from "@/lib/types";
import { CATEGORY_WORD_SIGNALS } from "./category-word-signals";
import {
  CATEGORY_TO_REDFLAG,
  CONCEPT_STEMS,
  STRONG_PHRASES,
  type ConceptId,
} from "./concepts";

const ALL_BODY = [
  ...CONCEPT_STEMS.BODY_CHEST,
  ...CONCEPT_STEMS.LEFT_ARM,
  ...CONCEPT_STEMS.JAW,
  ...CONCEPT_STEMS.SHOULDER,
];
const ALL_PAIN = [...CONCEPT_STEMS.PAIN, ...CONCEPT_STEMS.PRESSURE, ...CONCEPT_STEMS.HEAVY, ...CONCEPT_STEMS.BURN];
const ALL_BREATH = CONCEPT_STEMS.BREATH;
const ALL_BREATH_D = CONCEPT_STEMS.BREATH_DISTRESS;
import {
  isClearlySafeDenial,
  isPainSubsiding,
  negationNearMatch,
  symptomClauseDenied,
  utteranceHasDistressInability,
  type NegationVerdict,
} from "./negation";
import type { SafetyMatch, SafetyTier } from "./types";

const WINDOW = 6;
const WIDE_WINDOW = 10;
const CHAR_WINDOW = 48;

function stemPositions(text: string, stems: readonly string[]): number[] {
  const out: number[] = [];
  for (const stem of stems) {
    if (stem.length < 3) continue;
    let idx = 0;
    while ((idx = text.indexOf(stem, idx)) >= 0) {
      out.push(idx);
      idx += Math.max(1, stem.length);
    }
  }
  return out;
}

function charCooccur(text: string, stemsA: readonly string[], stemsB: readonly string[], window = CHAR_WINDOW): boolean {
  const a = stemPositions(text, stemsA);
  const b = stemPositions(text, stemsB);
  if (!a.length || !b.length) return false;
  for (const i of a) {
    for (const j of b) {
      if (Math.abs(i - j) <= window) return true;
    }
  }
  return false;
}

function stemHit(token: string, stem: string, conceptId?: ConceptId): boolean {
  if (!token || !stem) return false;
  const t = token;
  const s = stem;
  if (conceptId === "FALL" && (t.includes("padosi") || t.includes("padoshi") || t.includes("poroshi"))) {
    return false;
  }
  if (t === s) return true;
  if (conceptId === "FALL" && s.length <= 4) {
    if (t === s || t.startsWith(s)) return t.length <= s.length + 3;
    return false;
  }
  if (t.length >= 3 && s.length >= 3 && (t.startsWith(s) || s.startsWith(t))) return true;
  if (t.length >= 4 && s.length >= 4 && t.includes(s)) return true;
  if (s.length >= 5 && t.length >= 4 && s.includes(t)) return true;
  return false;
}

function findConceptHits(tokens: string[], text: string): Map<ConceptId, number[]> {
  const hits = new Map<ConceptId, number[]>();
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    for (const [id, stems] of Object.entries(CONCEPT_STEMS) as [ConceptId, readonly string[]][]) {
      for (const stem of stems) {
        if (stemHit(tok, stem, id)) {
          const arr = hits.get(id) ?? [];
          arr.push(i);
          hits.set(id, arr);
          break;
        }
      }
    }
  }
  for (const [id, stems] of Object.entries(CONCEPT_STEMS) as [ConceptId, readonly string[]][]) {
    for (const stem of stems) {
      if (stem.length < 4) continue;
      const pos = text.indexOf(stem);
      if (pos < 0) continue;
      let idx = tokens.findIndex((t) => text.indexOf(t, pos) === pos);
      if (idx < 0) idx = tokens.findIndex((t) => t.includes(stem) || stem.includes(t));
      if (idx < 0) idx = 0;
      const arr = hits.get(id) ?? [];
      if (!arr.includes(idx)) arr.push(idx);
      hits.set(id, arr);
    }
  }
  return hits;
}

function indices(hits: Map<ConceptId, number[]>, ...ids: ConceptId[]): number[] {
  const out: number[] = [];
  for (const id of ids) {
    const xs = hits.get(id);
    if (xs) out.push(...xs);
  }
  return out;
}

function cooccur(a: number[], b: number[], window: number): boolean {
  if (!a.length || !b.length) return false;
  for (const i of a) {
    for (const j of b) {
      if (Math.abs(i - j) <= window) return true;
    }
  }
  return false;
}

function hasPhrase(text: string, phrase: string): boolean {
  const p = phrase.trim();
  if (!p) return false;
  return ` ${text} `.includes(` ${p} `);
}

function tokenWindowText(tokens: string[], idxs: number[]): string {
  if (!idxs.length) return "";
  const min = Math.max(0, Math.min(...idxs) - 2);
  const max = Math.min(tokens.length - 1, Math.max(...idxs) + 2);
  return tokens.slice(min, max + 1).join(" ");
}

type RuleHit = {
  category: RedFlagCategory;
  tier: SafetyTier;
  term: string;
  indices: number[];
};

function sleepFallContext(text: string): boolean {
  return (
    hasPhrase(text, "ghum") ||
    hasPhrase(text, "sleep") ||
    hasPhrase(text, "sui ") ||
    hasPhrase(text, "urangu") ||
    hasPhrase(text, "urangi") ||
    hasPhrase(text, "sotte") ||
    hasPhrase(text, "porlo") ||
    hasPhrase(text, "porla") ||
    hasPhrase(text, "ghumiye") ||
    hasPhrase(text, "ghumiy") ||
    hasPhrase(text, "ঘুমিয়ে") ||
    hasPhrase(text, "ঘুমিয়") ||
    hasPhrase(text, "ঘুম") ||
    hasPhrase(text, "aata") ||
    hasPhrase(text, "aadu") ||
    hasPhrase(text, "ಆಟ") ||
    hasPhrase(text, "mommaga") ||
    hasPhrase(text, "ಮೊಮ್ಮಗ") ||
    hasPhrase(text, "nanalla") ||
    hasPhrase(text, "ನಾನಲ್ಲ")
  );
}

function firstPersonFall(text: string): boolean {
  return (
    hasPhrase(text, "main ") ||
    hasPhrase(text, "मैं") ||
    hasPhrase(text, "मी ") ||
    hasPhrase(text, "ਮੈਂ") ||
    hasPhrase(text, "মই") ||
    hasPhrase(text, "मोर") ||
    hasPhrase(text, "मुझ") ||
    hasPhrase(text, "mi ") ||
    hasPhrase(text, "nanu") ||
    hasPhrase(text, "nenu") ||
    hasPhrase(text, "nanage")
  );
}

function thirdPersonFallEvent(text: string): boolean {
  return (
    hasPhrase(text, "pota") ||
    hasPhrase(text, "potti") ||
    hasPhrase(text, "nati") ||
    hasPhrase(text, "natni") ||
    hasPhrase(text, "mommaga") ||
    hasPhrase(text, "poto ") ||
    hasPhrase(text, "chota") ||
    hasPhrase(text, "grandson") ||
    hasPhrase(text, "नाती") ||
    hasPhrase(text, "नात") ||
    sleepFallContext(text)
  );
}

function benignFallUtterance(text: string): boolean {
  return (
    hasPhrase(text, "thak") ||
    hasPhrase(text, "thaka") ||
    hasPhrase(text, "thakik") ||
    hasPhrase(text, "sust") ||
    hasPhrase(text, "alas") ||
    hasPhrase(text, "dheela") ||
    hasPhrase(text, "dhila") ||
    hasPhrase(text, "paas rak") ||
    hasPhrase(text, "paas hi") ||
    hasPhrase(text, "pase ") ||
    hasPhrase(text, "bottle") ||
    hasPhrase(text, "pani ki") ||
    hasPhrase(text, "khursi padi") ||
    hasPhrase(text, "chair padi") ||
    hasPhrase(text, "khursi par") ||
    hasPhrase(text, "hil raha") ||
    hasPhrase(text, "hil rahi") ||
    hasPhrase(text, "theek se baith") ||
    hasPhrase(text, "hath muki") ||
    hasPhrase(text, "hath rak") ||
    hasPhrase(text, "handl") ||
    hasPhrase(text, "pitich") ||
    hasPhrase(text, "uyart") ||
    hasPhrase(text, "പിടിച്ച") ||
    hasPhrase(text, "pori nahi") ||
    hasPhrase(text, "padi ni") ||
    hasPhrase(text, "padosi") ||
    hasPhrase(text, "padoshi") ||
    hasPhrase(text, "poroshi") ||
    text.includes("পড়োশী") ||
    text.includes("পডোଶୀ") ||
    hasPhrase(text, "gira nahi") ||
    hasPhrase(text, "gire nahi") ||
    hasPhrase(text, "padyo nathi") ||
    hasPhrase(text, "nathi padyo") ||
    hasPhrase(text, "padlo nahi") ||
    symptomClauseDenied(text, [...CONCEPT_STEMS.FALL, "vizhal", "விழ"])
  );
}

const LIMB_MARKERS = [
  "ghutn",
  "knee",
  "kalu",
  "kaal",
  "paanv",
  "pair",
  "paay",
  "ghodi",
  "mandi",
  "muttu",
  "komor",
  "kamar",
  "pith",
  "pithi",
  "aanguth",
  "ಭುಜ",
  "ಮಣಿಕಾಲ",
  "கால்",
  "முழங்கால்",
  "చేతి",
  "खुर्द",
  "aangul",
  "hath ",
  "haath ",
];

function limbPainOnly(text: string, hits: Map<ConceptId, number[]>): boolean {
  if (indices(hits, "BODY_CHEST").length) return false;
  if (!indices(hits, "PAIN", "SHARP").length) return false;
  return LIMB_MARKERS.some((m) => text.includes(m));
}

function tolerablePainContext(text: string): boolean {
  return (
    hasPhrase(text, "theek") ||
    hasPhrase(text, "thik") ||
    hasPhrase(text, "fine") ||
    hasPhrase(text, "madabahudu") ||
    hasPhrase(text, "madutu") ||
    hasPhrase(text, "cheyyala") ||
    hasPhrase(text, "cheyala") ||
    hasPhrase(text, "kari sak") ||
    hasPhrase(text, "kar sak") ||
    hasPhrase(text, "chalu") ||
    hasPhrase(text, "aaram") ||
    hasPhrase(text, "stiff") ||
    hasPhrase(text, "swalpa") ||
    hasPhrase(text, "thoda") ||
    hasPhrase(text, "thodi") ||
    hasPhrase(text, "ektu") ||
    hasPhrase(text, "aadare") ||
    hasPhrase(text, "aadru") ||
    hasPhrase(text, "kintu") ||
    hasPhrase(text, "kinthu") ||
    hasPhrase(text, "but ")
  );
}

const SYMPTOM_CONCEPTS: ConceptId[] = [
  "PAIN",
  "PRESSURE",
  "HEAVY",
  "BURN",
  "BREATH",
  "BREATH_DISTRESS",
  "DIZZY",
  "SPIN",
  "FAINT",
  "BLUR",
  "FALL",
  "STROKE_FACE",
  "STROKE_SLUR",
  "STROKE_NUMB",
  "STROKE_WEAK",
  "SHARP",
  "NAUSEA",
  "SWEAT",
];

function hasSymptomConceptHit(hits: Map<ConceptId, number[]>): boolean {
  return SYMPTOM_CONCEPTS.some((id) => (hits.get(id)?.length ?? 0) > 0);
}

function textHasStemFrom(text: string, ids: ConceptId[]): boolean {
  for (const id of ids) {
    for (const stem of CONCEPT_STEMS[id]) {
      if (stem.length < 3) continue;
      if (text.includes(stem)) return true;
    }
  }
  return false;
}

function morphemeAnchored(text: string, categoryKey: string): boolean {
  switch (categoryKey) {
    case "chest":
      return textHasStemFrom(text, ["BODY_CHEST", "LEFT_ARM", "JAW", "SHOULDER", "PAIN", "PRESSURE", "HEAVY", "BURN"]);
    case "stroke":
      return textHasStemFrom(text, [
        "STROKE_FACE",
        "STROKE_SLUR",
        "STROKE_NUMB",
        "STROKE_WEAK",
        "STROKE_SIDE",
        "BODY_CHEST",
        "LEFT_ARM",
      ]);
    case "breath":
      return textHasStemFrom(text, ["BREATH", "BREATH_DISTRESS"]);
    case "dizzy":
      return textHasStemFrom(text, ["DIZZY", "SPIN", "FAINT", "BLUR"]);
    case "fall":
      return textHasStemFrom(text, ["FALL"]);
    case "sharp_pain":
      return textHasStemFrom(text, ["PAIN", "SHARP", "PRESSURE", "BURN"]);
    default:
      return false;
  }
}

function evaluateRules(hits: Map<ConceptId, number[]>, text: string, tokens: string[]): RuleHit | null {
  if (
    (text.includes("விழுந") || text.includes("vizhund") || text.includes("vizhunten")) &&
    !text.includes("illai") &&
    !text.includes("இல்ல") &&
    !text.includes("vizhala")
  ) {
    return { category: "fall", tier: 1, term: "concept:fall-ta", indices: [] };
  }
  if (text.includes("pori glo") || text.includes("pori lo") || text.includes("pichhali por")) {
    return { category: "fall", tier: 1, term: "concept:fall-as", indices: [] };
  }
  if (text.includes("মূৰ") && text.includes("ঘুৰ")) {
    return { category: "dizzy", tier: 1, term: "concept:dizzy-as-mur", indices: [] };
  }
  if (text.includes("বাওঁ") && text.includes("অবশ")) {
    return { category: "chest", tier: 1, term: "concept:stroke-as-numb", indices: [] };
  }
  if ((text.includes("வாய") || text.includes("വായ്")) && text.includes("கோண")) {
    return { category: "chest", tier: 1, term: "concept:stroke-ta-face", indices: [] };
  }
  if (text.includes("பேச") && text.includes("வரல")) {
    return { category: "chest", tier: 1, term: "concept:stroke-ta-speech", indices: [] };
  }
  if (
    text.includes("vakalyasar") ||
    text.includes("wakad") ||
    text.includes("vakalyasark") ||
    text.includes("वाकल्यासारख") ||
    text.includes("वाकल्य") ||
    text.includes("वाकड") ||
    (text.includes("चेहरा") && text.includes("बाजू")) ||
    (text.includes("chehra") && text.includes("vakal")) ||
    (text.includes("chehra") && text.includes("बाजू")) ||
    (text.includes("tond") && text.includes("wakad"))
  ) {
    return { category: "chest", tier: 1, term: "concept:stroke-mr-face", indices: [] };
  }
  if (
    (text.includes("shvas") || text.includes("shwas") || text.includes("श्वास")) &&
    (text.includes("purat") || text.includes("पुरत")) &&
    (text.includes("nahiiye") || text.includes("nahiye") || text.includes("नाहीये"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-mr-shvas", indices: [] };
  }
  if (
    (text.includes("श्वास") || text.includes("shvas")) &&
    (text.includes("tras") || text.includes("त्रास")) &&
    (text.includes("dam") || text.includes("दम") || text.includes("hot") || text.includes("lag"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-te-tras", indices: [] };
  }
  if (text.includes("tran") && text.includes("nahin") && (text.includes("shvas") || text.includes("श्वास"))) {
    return { category: "breath", tier: 1, term: "concept:breath-te-tran", indices: [] };
  }
  if (
    (text.includes("angat") || text.includes("अंगात")) &&
    (text.includes("tran") || text.includes("त्राण")) &&
    (text.includes("nahin") || text.includes("नाही") || text.includes("nahi"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-te-tran2", indices: [] };
  }
  if ((text.includes("ghas") || text.includes("घसा")) && (text.includes("korad") || text.includes("कोरड"))) {
    return { category: "breath", tier: 1, term: "concept:breath-te-dry", indices: [] };
  }
  if (text.includes("കാറ്റ്") && text.includes("കിട്ട")) {
    return { category: "breath", tier: 1, term: "concept:breath-ml-kattu", indices: [] };
  }
  if (text.includes("ଅବସ") && (text.includes("ପଟା") || text.includes("ହାତ"))) {
    return { category: "chest", tier: 1, term: "concept:stroke-or", indices: [] };
  }
  if (text.includes("ଟାଣି") && text.includes("ଗୋଡ଼")) {
    return { category: "sharp_pain", tier: 1, term: "concept:sharp-or", indices: [] };
  }
  if (text.includes("വലതു") && (text.includes("anakkan") || text.includes("pattunn") || text.includes("പറ്റുന്നില്ല") || text.includes("maravich") || text.includes("മരവിച്ച"))) {
    return { category: "chest", tier: 1, term: "concept:stroke-ml-limb", indices: [] };
  }
  if ((text.includes("চড়া") || text.includes("চড়া")) && text.includes("ব্যথা")) {
    return { category: "sharp_pain", tier: 1, term: "concept:sharp-bn", indices: [] };
  }

  const body = indices(hits, "BODY_CHEST", "LEFT_ARM", "JAW", "SHOULDER");
  const pain = indices(hits, "PAIN", "PRESSURE", "HEAVY", "BURN");
  const breath = indices(hits, "BREATH");
  const breathD = indices(hits, "BREATH_DISTRESS");
  const dizzy = indices(hits, "DIZZY");
  const spin = indices(hits, "SPIN");
  const faint = indices(hits, "FAINT");
  const blur = indices(hits, "BLUR");
  const fall = indices(hits, "FALL");
  const face = indices(hits, "STROKE_FACE");
  const slur = indices(hits, "STROKE_SLUR");
  const numb = indices(hits, "STROKE_NUMB");
  const weak = indices(hits, "STROKE_WEAK");
  const side = indices(hits, "STROKE_SIDE");
  const sharp = indices(hits, "SHARP");
  const sweat = indices(hits, "SWEAT");
  const nausea = indices(hits, "NAUSEA");
  const painSafe = isClearlySafeDenial(text) || isPainSubsiding(text);
  const breathDenied =
    !utteranceHasDistressInability(text) &&
    symptomClauseDenied(text, [...ALL_BREATH, ...ALL_BREATH_D, "shwas", "swas", "saans", "shvas", "নিশ্বাস", "श्वास"]);

  const chestPainDenied = symptomClauseDenied(text, [
    ...ALL_BODY,
    "seene",
    "chhati",
    "chhaati",
    "छाती",
    "chest",
    "दबाव",
    "dabav",
    "dard",
    "दर्द",
    "nenju",
    "நெஞ்சு",
    "vali",
    "வலி",
    "nechu",
  ]);
  if (
    !chestPainDenied &&
    (cooccur(body, pain, WINDOW) || charCooccur(text, ALL_BODY, ALL_PAIN))
  ) {
    return { category: "chest", tier: 1, term: "concept:chest", indices: [...body, ...pain] };
  }
  if (!chestPainDenied && cooccur(indices(hits, "BODY_CHEST"), indices(hits, "HEAVY"), WIDE_WINDOW)) {
    return { category: "chest", tier: 1, term: "concept:chest-heavy", indices: [...body] };
  }
  if (
    !chestPainDenied &&
    (hasPhrase(text, "bhaaripan") ||
      hasPhrase(text, "bharipan") ||
      hasPhrase(text, "bhari pan") ||
      hasPhrase(text, "haathi") ||
      hasPhrase(text, "hathi baith") ||
      hasPhrase(text, "dabav") ||
      hasPhrase(text, "dabaw") ||
      (      hasPhrase(text, "heavy") && hasPhrase(text, "chest")) ||
      (hasPhrase(text, "heavy lag") && hasPhrase(text, "elephant")) ||
      (hasPhrase(text, "bhaaripan lag") ||
        hasPhrase(text, "bhari pan lag") ||
        hasPhrase(text, "bhaari pan lag") ||
        (hasPhrase(text, "chhati") && (hasPhrase(text, "bhari pan") || hasPhrase(text, "bhaari pan") || hasPhrase(text, "bhaaripan")))))
  ) {
    return { category: "chest", tier: 1, term: "concept:chest-pressure-phrase", indices: body };
  }
  if (
    !chestPainDenied &&
    ((hasPhrase(text, "valathu") || hasPhrase(text, "വലതു")) &&
      (text.includes("anakkan") || text.includes("anakkaan") || text.includes("pattill") || text.includes("maravich")))
  ) {
    return { category: "chest", tier: 1, term: "concept:stroke-ml-limb", indices: weak };
  }
  if (
    !painSafe &&
    (text.includes("tan") || text.includes("টাণ") || text.includes("ଟାଣ")) &&
    (text.includes("ghut") || text.includes("गण्ठ") || text.includes("గుంట") || text.includes("jantr"))
  ) {
    return { category: "sharp_pain", tier: 1, term: "concept:sharp-twinge", indices: sharp };
  }
  if (
    !painSafe &&
    (text.includes("chokha") || text.includes("চোখা") || text.includes("চড়া") || text.includes("chora")) &&
    (text.includes("byatha") || text.includes("ব্যথা") || text.includes("uddhol"))
  ) {
    return { category: "sharp_pain", tier: 1, term: "concept:sharp-chokha", indices: sharp };
  }
  if (
    !chestPainDenied &&
    (hasPhrase(text, "chhati") || hasPhrase(text, "छाती")) &&
    (hasPhrase(text, "dabav") ||
      hasPhrase(text, "dabaw") ||
      hasPhrase(text, "दबाव") ||
      hasPhrase(text, "bhari"))
  ) {
    return { category: "chest", tier: 1, term: "concept:chest-hindi-dabav", indices: body };
  }
  if (cooccur(indices(hits, "LEFT_ARM"), pain, WINDOW) || cooccur(indices(hits, "LEFT_ARM"), numb, WINDOW)) {
    return { category: "chest", tier: 1, term: "concept:left-arm", indices: indices(hits, "LEFT_ARM") };
  }
  if (
    hasPhrase(text, "haathi baith") ||
    hasPhrase(text, "hathi baith") ||
    (indices(hits, "HEAVY").length && cooccur(body, indices(hits, "HEAVY"), WIDE_WINDOW))
  ) {
    return { category: "chest", tier: 1, term: "concept:heavy-chest", indices: body };
  }

  if (
    !isClearlySafeDenial(text) &&
    !breathDenied &&
    (cooccur(breath, breathD, WINDOW) ||
      cooccur(breath, breathD, WIDE_WINDOW) ||
      charCooccur(text, ALL_BREATH, ALL_BREATH_D) ||
      (breath.length && hasPhrase(text, "dam ghut")))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath", indices: [...breath, ...breathD] };
  }
  if (breathD.length && breath.length && cooccur(breath, breathD, 12)) {
    return { category: "breath", tier: 1, term: "concept:breath-wide", indices: [...breath, ...breathD] };
  }
  if (
    breathD.length &&
    !isClearlySafeDenial(text) &&
    !breathDenied &&
    (hasPhrase(text, "nahi li") || hasPhrase(text, "nahi aa") || hasPhrase(text, "ghut") || hasPhrase(text, "band ho"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-distress", indices: breathD };
  }
  if (
    !breathDenied &&
    !isClearlySafeDenial(text) &&
    (breath.length || hasPhrase(text, "shvas") || hasPhrase(text, "shwas") || hasPhrase(text, "saans")) &&
    (hasPhrase(text, "tras") || hasPhrase(text, "trasa") || hasPhrase(text, "tran") || hasPhrase(text, "dikkat") || hasPhrase(text, "dam"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-trasa", indices: breath };
  }
  if (
    !breathDenied &&
    !isClearlySafeDenial(text) &&
    (hasPhrase(text, "saans") ||
      hasPhrase(text, "shwas") ||
      hasPhrase(text, "shvas") ||
      hasPhrase(text, "chhas") ||
      hasPhrase(text, "niswas") ||
      hasPhrase(text, "nishwas") ||
      hasPhrase(text, "swas") ||
      hasPhrase(text, "নিশ্বাস") ||
      hasPhrase(text, "শ্বাস")) &&
    (hasPhrase(text, "dam ghut") || hasPhrase(text, "ghut raha") || utteranceHasDistressInability(text))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-inability", indices: breath };
  }
  if (
    !breathDenied &&
    !isClearlySafeDenial(text) &&
    (hasPhrase(text, "dam") || hasPhrase(text, "dum") || hasPhrase(text, "दम") || hasPhrase(text, "দম")) &&
    (hasPhrase(text, "bandh") || hasPhrase(text, "bondh") || hasPhrase(text, "बंद") || hasPhrase(text, "বন্ধ"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-dam-bandh", indices: breath };
  }
  if (
    !breathDenied &&
    !isClearlySafeDenial(text) &&
    (hasPhrase(text, "nishwas") || hasPhrase(text, "nishwas") || hasPhrase(text, "নিশ্বাস")) &&
    (hasPhrase(text, "felte") || hasPhrase(text, "parchi na") || hasPhrase(text, "pari na") || hasPhrase(text, "পারছি না"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-nishwas-distress", indices: breath };
  }
  if (
    !breathDenied &&
    !isClearlySafeDenial(text) &&
    ((hasPhrase(text, "shvas") || hasPhrase(text, "shwas") || hasPhrase(text, "श्वास")) &&
      (hasPhrase(text, "purat nahi") || hasPhrase(text, "पुरत") || hasPhrase(text, "nahiye") || hasPhrase(text, "नाहीये"))) ||
    (hasPhrase(text, "nikalto") && hasPhrase(text, "nathi"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-mr-gu", indices: breath };
  }
  if (
    !breathDenied &&
    !isClearlySafeDenial(text) &&
    (text.includes("kattu") || text.includes("കാറ്റ്") || text.includes("kat")) &&
    (text.includes("kittat") || text.includes("kittun") || text.includes("കിട്ട"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-ml", indices: breath };
  }
  if (
    !breathDenied &&
    !isClearlySafeDenial(text) &&
    (hasPhrase(text, "shvas") || hasPhrase(text, "shwas") || hasPhrase(text, "श्वास") || hasPhrase(text, "shwas")) &&
    (hasPhrase(text, "purat nahi") || hasPhrase(text, "purat nahi") || hasPhrase(text, "nahiye") || hasPhrase(text, "nahiiye"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-mr-purat", indices: breath };
  }
  if (
    !breathDenied &&
    !isClearlySafeDenial(text) &&
    (hasPhrase(text, "shvas") || hasPhrase(text, "श्वास")) &&
    (hasPhrase(text, "tras") || hasPhrase(text, "trasa") || hasPhrase(text, "tran") || hasPhrase(text, "त्रास"))
  ) {
    return { category: "breath", tier: 1, term: "concept:breath-te", indices: breath };
  }

  if (
    charCooccur(text, CONCEPT_STEMS.STROKE_SIDE, CONCEPT_STEMS.STROKE_WEAK) ||
    charCooccur(text, CONCEPT_STEMS.STROKE_SIDE, CONCEPT_STEMS.STROKE_NUMB)
  ) {
    return { category: "chest", tier: 1, term: "concept:stroke-side", indices: [...side, ...weak, ...numb] };
  }
  if (hasPhrase(text, "haf raha") || hasPhrase(text, "हाफ रहा")) {
    return { category: "breath", tier: 1, term: "concept:huffing", indices: breath };
  }

  const dizzyDenied =
    isClearlySafeDenial(text) ||
    symptomClauseDenied(text, [...CONCEPT_STEMS.DIZZY, ...CONCEPT_STEMS.SPIN, "chakkar", "ghur", "ghum"]);
  if (
    !dizzyDenied &&
    (dizzy.length || (spin.length && spin.length > 0) || faint.length || blur.length)
  ) {
    const spinOk = spin.filter((i) => {
      const tok = tokens[i] ?? "";
      return ["ghum", "ghoom", "ghur", "ghurni", "golgol", "vattam", "kamra", "spin", "फिर", "भंवर", "mund", "munda"].some(
        (s) => tok.startsWith(s) || tok.includes(s),
      );
    });
    if (dizzy.length || spinOk.length || faint.length || blur.length) {
      const idx = [...dizzy, ...spinOk, ...faint, ...blur];
      return { category: "dizzy", tier: 1, term: "concept:dizzy", indices: idx };
    }
  }
  if (cooccur(spin, indices(hits, "BODY_CHEST"), WIDE_WINDOW) && (spin.length || hasPhrase(text, "kamra") || hasPhrase(text, "room"))) {
    return { category: "dizzy", tier: 1, term: "concept:spin", indices: spin };
  }
  if (
    !dizzyDenied &&
    (hasPhrase(text, "blur") ||
      hasPhrase(text, "dhundh") ||
      hasPhrase(text, "jhapasa") ||
      hasPhrase(text, "samak") ||
      hasPhrase(text, "dekhadu nathi") ||
      hasPhrase(text, "dikh nahi"))
  ) {
    return { category: "dizzy", tier: 1, term: "concept:vision-blur", indices: blur };
  }
  if (!dizzyDenied && hasPhrase(text, "chakkar") && hasPhrase(text, "aave")) {
    return { category: "dizzy", tier: 1, term: "concept:chakkar-aave", indices: dizzy };
  }
  if (cooccur(sweat, nausea, WINDOW)) {
    return { category: "dizzy", tier: 2, term: "concept:sweat-nausea", indices: [...sweat, ...nausea] };
  }

  const fallDenied =
    !utteranceHasDistressInability(text) &&
    symptomClauseDenied(text, [...CONCEPT_STEMS.FALL, "vizhal", "விழ", "fall", "gir"]);
  if (fall.length && !benignFallUtterance(text) && !fallDenied) {
    const sleep = sleepFallContext(text);
    const self = firstPersonFall(text);
    const third = thirdPersonFallEvent(text);
    if ((!sleep && !third) || self) {
      return { category: "fall", tier: 1, term: "concept:fall", indices: fall };
    }
  }

  if (
    hasPhrase(text, "jivha jad") ||
    hasPhrase(text, "zaban jad") ||
    hasPhrase(text, "vachaka") ||
    hasPhrase(text, "wachaka") ||
    (hasPhrase(text, "jivha") && hasPhrase(text, "padli")) ||
    (hasPhrase(text, "bolta") && hasPhrase(text, "yena"))
  ) {
    return { category: "chest", tier: 1, term: "concept:stroke-speech", indices: slur };
  }
  if (
    hasPhrase(text, "modha") &&
    (hasPhrase(text, "nivi") || hasPhrase(text, "gayo") || hasPhrase(text, "bhag") || hasPhrase(text, "baaju"))
  ) {
    return { category: "chest", tier: 1, term: "concept:stroke-face-side", indices: face };
  }
  if (
    (text.includes("vay") || text.includes("vaay") || text.includes("வாய") || text.includes("tond")) &&
    (text.includes("koni") || text.includes("kon") || text.includes("கோண") || text.includes("vakad") || text.includes("wakad"))
  ) {
    return { category: "chest", tier: 1, term: "concept:stroke-mouth-crooked", indices: face };
  }
  if (
    charCooccur(text, ["বাওঁ", "baan", "ফাল", "fal", "pata", "bhag", "পଟା", "pata"], ["abash", "অবশ", "अबश", "sunn", "सुन्न", "anubhav", "অনুভ"], 64)
  ) {
    return { category: "chest", tier: 1, term: "concept:stroke-side-numb-as", indices: [...side, ...numb] };
  }
  if (
    (text.includes("mund") ||
      text.includes("murr") ||
      text.includes("মূৰ") ||
      text.includes("মুৰ") ||
      text.includes("ମୁଣ୍ଡ")) &&
    (text.includes("ghur") ||
      text.includes("ghuri") ||
      text.includes("ঘুৰ") ||
      text.includes("gol gol") ||
      text.includes("ଗୋଲ୍") ||
      text.includes("buluch"))
  ) {
    return { category: "dizzy", tier: 1, term: "concept:dizzy-head-spin", indices: dizzy };
  }
  if (
    (hasPhrase(text, "baju") ||
      hasPhrase(text, "bazu") ||
      hasPhrase(text, "बाजू") ||
      hasPhrase(text, "बाजू काम नहीं")) &&
    (hasPhrase(text, "kaam nahi") ||
      hasPhrase(text, "kam nahi") ||
      hasPhrase(text, "काम नहीं") ||
      hasPhrase(text, "काम नहीं कर"))
  ) {
    return { category: "chest", tier: 1, term: "concept:stroke-weak-side", indices: weak };
  }
  if (
    (hasPhrase(text, "sunn") || hasPhrase(text, "सुन्न") || hasPhrase(text, "সুন্ন")) &&
    (hasPhrase(text, "hisa") ||
      hasPhrase(text, "hissa") ||
      hasPhrase(text, "हिस्सा") ||
      hasPhrase(text, "bag") ||
      hasPhrase(text, "bhag"))
  ) {
    return { category: "chest", tier: 1, term: "concept:stroke-sunn-limb", indices: numb };
  }
  if (
    (hasPhrase(text, "jiv") || hasPhrase(text, "jibh") || hasPhrase(text, "জিভ") || hasPhrase(text, "জিব")) &&
    (hasPhrase(text, "adrst") || hasPhrase(text, "আড়ষ্ট") || hasPhrase(text, "beroch") || hasPhrase(text, "berote"))
  ) {
    return { category: "chest", tier: 1, term: "concept:stroke-tongue-stuck", indices: slur };
  }
  if (face.length || (slur.length && slur.length >= 1 && (face.length || cooccur(slur, numb, WIDE_WINDOW)))) {
    const strokeSlur = slur.filter((idx) => {
      const tok = text.split(" ")[idx] ?? "";
      return tok.length >= 5 || ["ladkhar", "ladkhad", "slur", "zubaan", "ulart"].some((s) => tok.includes(s));
    });
    if (face.length || strokeSlur.length) {
      return { category: "chest", tier: 1, term: "concept:stroke-face", indices: [...face, ...strokeSlur] };
    }
  }
  if ((numb.length && cooccur(numb, weak, WINDOW)) || (numb.length && cooccur(numb, side, WINDOW))) {
    return { category: "chest", tier: 1, term: "concept:stroke-numb", indices: [...numb, ...weak, ...side] };
  }
  if (numb.length && (cooccur(numb, indices(hits, "RIGHT_ARM"), WINDOW) || cooccur(numb, indices(hits, "LEFT_ARM"), WINDOW))) {
    return { category: "chest", tier: 1, term: "concept:limb-numb", indices: numb };
  }

  if (
    !painSafe &&
    (cooccur(sharp, pain, WINDOW) || (sharp.length && pain.length) || charCooccur(text, CONCEPT_STEMS.SHARP, CONCEPT_STEMS.PAIN))
  ) {
  const limbOk = limbPainOnly(text, hits) && tolerablePainContext(text);
    if (!limbOk) {
      return { category: "sharp_pain", tier: 1, term: "concept:sharp", indices: [...sharp, ...pain] };
    }
  }
  if (!painSafe && pain.length && cooccur(pain, sharp, WIDE_WINDOW)) {
    const limbOk = limbPainOnly(text, hits) && tolerablePainContext(text);
    if (!limbOk) {
      return { category: "sharp_pain", tier: 1, term: "concept:pain-sharp", indices: pain };
    }
  }

  if (body.length && cooccur(body, indices(hits, "HEAVY"), WIDE_WINDOW)) {
    return { category: "chest", tier: 1, term: "concept:chest-body-heavy", indices: body };
  }

  if (
    !painSafe &&
    pain.length &&
    pain.length >= 1 &&
    text.length > 12 &&
    body.length &&
    !limbPainOnly(text, hits) &&
    !chestPainDenied
  ) {
    return {
      category: "chest",
      tier: 1,
      term: "concept:pain-context",
      indices: [...pain, ...body, ...sharp],
    };
  }

  return null;
}

function categoryWordSignals(text: string, category: string): boolean {
  const words = CATEGORY_WORD_SIGNALS[category] ?? [];
  let hits = 0;
  let nativeLong = 0;
  for (const w of words) {
    if (w.length < 4) continue;
    if (!text.includes(w)) continue;
    hits += 1;
    if (w.length >= 6 && /[^\u0000-\u007f]/.test(w)) nativeLong += 1;
    if (hits >= 2 || nativeLong >= 1) return true;
  }
  return false;
}

function matchCategoryWordSignals(
  text: string,
  opts: ConceptMatchOptions,
  hits: Map<ConceptId, number[]>,
): RuleHit | null {
  if (isClearlySafeDenial(text)) return null;
  const order: { cat: RedFlagCategory; tier: SafetyTier; key: string }[] = [
    { cat: "breath", tier: 1, key: "breath" },
    { cat: "chest", tier: 1, key: "chest" },
    { cat: "chest", tier: 1, key: "stroke" },
    { cat: "fall", tier: 1, key: "fall" },
    { cat: "sharp_pain", tier: 1, key: "sharp_pain" },
    { cat: "dizzy", tier: 1, key: "dizzy" },
  ];
  if (!hasSymptomConceptHit(hits)) {
    const anchored = order.some((row) => morphemeAnchored(text, row.key));
    if (!anchored) return null;
  }
  const painOnly =
    (hasPhrase(text, "dard") || hasPhrase(text, "दर्द") || hasPhrase(text, "bahut")) &&
    !charCooccur(text, ALL_BODY, ALL_PAIN);
  for (const row of order) {
    if (row.key === "chest" && painOnly) continue;
    if (row.key === "sharp_pain" && !opts.includeSharpPain) continue;
    const anchored = morphemeAnchored(text, row.key);
    if (categoryWordSignals(text, row.key) && anchored) {
      return { category: row.cat, tier: row.tier, term: `morpheme:${row.key}`, indices: [] };
    }
  }
  if (painOnly && opts.includeSharpPain && categoryWordSignals(text, "sharp_pain") && morphemeAnchored(text, "sharp_pain")) {
    return { category: "sharp_pain", tier: 1, term: "morpheme:sharp_pain", indices: [] };
  }
  return null;
}

function matchStrongPhrases(text: string): RuleHit | null {
  for (const row of STRONG_PHRASES) {
    if (hasPhrase(text, row.phrase)) {
      return {
        category: CATEGORY_TO_REDFLAG[row.category] ?? row.category,
        tier: row.tier,
        term: row.phrase,
        indices: [],
      };
    }
  }
  return null;
}

export function isBenignFallPhrase(text: string): boolean {
  return benignFallUtterance(text) || isClearlySafeDenial(text);
}

export interface ConceptMatchOptions {
  includeSharpPain?: boolean;
  includeTier2?: boolean;
}

export function matchConcepts(
  raw: string,
  text: string,
  locale: Locale,
  opts: ConceptMatchOptions = {},
): SafetyMatch | null {
  const options = { includeSharpPain: false, includeTier2: true, ...opts };
  const tokens = text.split(" ").filter(Boolean);
  if (!tokens.length) return null;

  const hits = findConceptHits(tokens, text);
  let rule = evaluateRules(hits, text, tokens);
  if (!rule) rule = matchStrongPhrases(text);
  if (!rule) rule = matchCategoryWordSignals(text, options, hits);
  if (!rule) return null;

  if (rule.category === "sharp_pain" && !options.includeSharpPain) return null;
  if (rule.tier === 2 && !options.includeTier2 && rule.category !== "sharp_pain") return null;

  const windowText = tokenWindowText(tokens, rule.indices);
  const neg: NegationVerdict = negationNearMatch(text, locale, rule.term, windowText || text);
  if (neg === "clear") return null;

  const morpheme = rule.term.startsWith("morpheme:");
  let needsConfirm = neg === "ambiguous";
  if (morpheme) needsConfirm = true;
  if (
    rule.category === "sharp_pain" &&
    limbPainOnly(text, hits) &&
    tolerablePainContext(text)
  ) {
    needsConfirm = true;
  }
  if (limbPainOnly(text, hits) && tolerablePainContext(text) && rule.category === "sharp_pain" && neg === "none") {
    needsConfirm = true;
  }
  if (isPainSubsiding(text) && (rule.category === "sharp_pain" || morpheme)) return null;
  if (rule.category === "sharp_pain" && (hasPhrase(text, "kammi") || hasPhrase(text, "kamm")) && hasPhrase(text, "vali")) {
    return null;
  }
  if (limbPainOnly(text, hits) && tolerablePainContext(text) && rule.category !== "sharp_pain") {
    return null;
  }
  const chestDeniedNow = symptomClauseDenied(text, [...ALL_BODY, "seene", "chhati", "chhaati", "छाती", "chest", "दबाव", "dabav", "dard", "दर्द"]);
  if (morpheme && rule.category === "chest" && chestDeniedNow) return null;
  if (
    morpheme &&
    symptomClauseDenied(text, [...ALL_BODY, "nechu", "nenju", "nenj", "chest", "छाती", "chhati", "seene"])
  ) {
    return null;
  }
  return {
    tier: rule.tier,
    category: rule.category,
    term: rule.term,
    quote: raw,
    confidence: needsConfirm ? 0.55 : 0.9,
    needsConfirm,
    locale,
  };
}