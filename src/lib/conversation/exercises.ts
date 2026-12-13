import type { Condition, ElderLimits, Routine } from "@/lib/types";
import { resolveElderLimits } from "./limits";

export interface Bilingual {
  roman: string;
  deva: string;
}

export interface Exercise {
  id: string;
  name: Bilingual;
  english: string;
  instruction: Bilingual;
  /** What Sahara counts: repetitions or seconds of holding. */
  unit: "reps" | "seconds";
  count: number;
  quickCount: number;
  requires?: { standing?: boolean; overhead?: boolean };
  contraindications?: ("deep_bend" | "knee_load" | "hip_precautions")[];
}

const b = (roman: string, deva: string): Bilingual => ({ roman, deva });

export const EXERCISES: Record<string, Exercise> = {
  sit_to_stand: {
    id: "sit_to_stand",
    requires: { standing: true },
    contraindications: ["knee_load", "hip_precautions"],
    name: b("kursi se uthna-baithna", "कुर्सी से उठना-बैठना"),
    english: "Chair sit-to-stand",
    instruction: b(
      "Kursi ke kinare baithiye. Haath ghutno par rakhiye. Dheere se uthiye, phir dheere se baithiye.",
      "कुर्सी के किनारे बैठिए। हाथ घुटनों पर रखिए। धीरे से उठिए, फिर धीरे से बैठिए।",
    ),
    unit: "reps",
    count: 5,
    quickCount: 3,
  },
  leg_raise: {
    id: "leg_raise",
    contraindications: ["knee_load"],
    name: b("baithe-baithe pair uthana", "बैठे-बैठे पैर उठाना"),
    english: "Seated leg raises",
    instruction: b(
      "Kursi par seedhe baithiye. Ek pair seedha aage uthaiye, do second rokiye, phir neeche. Phir doosra pair.",
      "कुर्सी पर सीधे बैठिए। एक पैर सीधा आगे उठाइए, दो सेकंड रोकिए, फिर नीचे। फिर दूसरा पैर।",
    ),
    unit: "reps",
    count: 6,
    quickCount: 3,
  },
  ankle_circles: {
    id: "ankle_circles",
    name: b("takhne ghumana", "टखने घुमाना"),
    english: "Ankle circles",
    instruction: b(
      "Pair thoda uthaiye aur panje ko gol-gol ghumaiye. Aaram se, jaldi nahi.",
      "पैर थोड़ा उठाइए और पंजे को गोल-गोल घुमाइए। आराम से, जल्दी नहीं।",
    ),
    unit: "reps",
    count: 6,
    quickCount: 3,
  },
  chair_balance: {
    id: "chair_balance",
    requires: { standing: true },
    contraindications: ["hip_precautions"],
    name: b("kursi pakad kar santulan", "कुर्सी पकड़ कर संतुलन"),
    english: "Standing balance holding a chair",
    instruction: b(
      "Kursi ki peeth pakad kar khade ho jaiye. Ek pair thoda uthaiye aur santulan banaiye. Kursi chhodiye mat.",
      "कुर्सी की पीठ पकड़ कर खड़े हो जाइए। एक पैर थोड़ा उठाइए और संतुलन बनाइए। कुर्सी छोड़िए मत।",
    ),
    unit: "seconds",
    count: 10,
    quickCount: 3,
  },
  finger_bends: {
    id: "finger_bends",
    name: b("ungliyan modna", "उँगलियाँ मोड़ना"),
    english: "Finger bends",
    instruction: b(
      "Haath mez par rakhiye. Ek-ek ungli dheere se modiye, phir seedhi kijiye.",
      "हाथ मेज़ पर रखिए। एक-एक उँगली धीरे से मोड़िए, फिर सीधी कीजिए।",
    ),
    unit: "reps",
    count: 5,
    quickCount: 3,
  },
  fist_open_close: {
    id: "fist_open_close",
    name: b("mutthi kholna-band karna", "मुट्ठी खोलना-बंद करना"),
    english: "Fist open-close",
    instruction: b(
      "Dheere se mutthi band kijiye, phir poori tarah kholiye. Zor mat lagaiye.",
      "धीरे से मुट्ठी बंद कीजिए, फिर पूरी तरह खोलिए। ज़ोर मत लगाइए।",
    ),
    unit: "reps",
    count: 8,
    quickCount: 3,
  },
  wrist_rotation: {
    id: "wrist_rotation",
    name: b("kalai ghumana", "कलाई घुमाना"),
    english: "Wrist rotation",
    instruction: b(
      "Kohni mez par tikaiye. Kalai ko dheere se gol ghumaiye, jitna aaram se ho sake.",
      "कोहनी मेज़ पर टिकाइए। कलाई को धीरे से गोल घुमाइए, जितना आराम से हो सके।",
    ),
    unit: "reps",
    count: 6,
    quickCount: 3,
  },
  ball_squeeze: {
    id: "ball_squeeze",
    name: b("naram gend dabana", "नरम गेंद दबाना"),
    english: "Soft ball squeeze",
    instruction: b(
      "Naram gend ya mude hue rumaal ko haath mein lijiye. Halka sa dabaiye, phir chhodiye.",
      "नरम गेंद या मुड़े हुए रूमाल को हाथ में लीजिए। हल्का सा दबाइए, फिर छोड़िए।",
    ),
    unit: "reps",
    count: 8,
    quickCount: 3,
  },
  pelvic_tilt: {
    id: "pelvic_tilt",
    name: b("baithe-baithe kamar jhulana", "बैठे-बैठे कमर झुलाना"),
    english: "Seated pelvic tilt",
    instruction: b(
      "Kursi par seedhe baithiye. Kamar ko halka sa aage le jaiye, phir peeche. Dheere-dheere.",
      "कुर्सी पर सीधे बैठिए। कमर को हल्का सा आगे ले जाइए, फिर पीछे। धीरे-धीरे।",
    ),
    unit: "reps",
    count: 6,
    quickCount: 3,
  },
  seated_cat_camel: {
    id: "seated_cat_camel",
    name: b("peeth gol aur seedhi karna", "पीठ गोल और सीधी करना"),
    english: "Seated cat-camel",
    instruction: b(
      "Haath ghutno par rakhiye. Peeth ko gol kijiye, phir seena aage karke seedha kijiye.",
      "हाथ घुटनों पर रखिए। पीठ को गोल कीजिए, फिर सीना आगे करके सीधा कीजिए।",
    ),
    unit: "reps",
    count: 6,
    quickCount: 3,
  },
  side_bend: {
    id: "side_bend",
    requires: { overhead: true },
    contraindications: ["deep_bend"],
    name: b("bagal mein jhukna", "बगल में झुकना"),
    english: "Seated side bend",
    instruction: b(
      "Ek haath upar uthaiye aur halka sa doosri taraf jhukiye. Phir doosri taraf.",
      "एक हाथ ऊपर उठाइए और हल्का सा दूसरी तरफ़ झुकिए। फिर दूसरी तरफ़।",
    ),
    unit: "reps",
    count: 4,
    quickCount: 2,
  },
  wall_stand: {
    id: "wall_stand",
    requires: { standing: true },
    name: b("deewar se peeth lagakar khade hona", "दीवार से पीठ लगाकर खड़े होना"),
    english: "Wall posture hold",
    instruction: b(
      "Deewar se peeth aur sir lagakar seedhe khade hoiye. Kandhe dheele rakhiye aur saans lete rahiye.",
      "दीवार से पीठ और सिर लगाकर सीधे खड़े होइए। कंधे ढीले रखिए और साँस लेते रहिए।",
    ),
    unit: "seconds",
    count: 10,
    quickCount: 3,
  },
  march_in_place: {
    id: "march_in_place",
    requires: { standing: true },
    name: b("kursi pakad kar kadamtaal", "कुर्सी पकड़ कर कदमताल"),
    english: "Marching in place holding a chair",
    instruction: b(
      "Kursi pakad kar khade hoiye. Ek-ek karke ghutne upar uthaiye, jaise dheere chal rahe hon.",
      "कुर्सी पकड़ कर खड़े होइए। एक-एक करके घुटने ऊपर उठाइए, जैसे धीरे चल रहे हों।",
    ),
    unit: "reps",
    count: 8,
    quickCount: 3,
  },
  wall_pushup: {
    id: "wall_pushup",
    requires: { standing: true },
    name: b("deewar par push-up", "दीवार पर पुश-अप"),
    english: "Wall push-ups",
    instruction: b(
      "Deewar se ek haath door khade hoiye. Hatheliyan deewar par rakhiye. Dheere se aage jhukiye, phir peeche.",
      "दीवार से एक हाथ दूर खड़े होइए। हथेलियाँ दीवार पर रखिए। धीरे से आगे झुकिए, फिर पीछे।",
    ),
    unit: "reps",
    count: 6,
    quickCount: 3,
  },
  heel_raise: {
    id: "heel_raise",
    requires: { standing: true },
    name: b("panjon par uthna", "पंजों पर उठना"),
    english: "Heel raises holding a chair",
    instruction: b(
      "Kursi pakad kar khade hoiye. Edhiyan upar uthaiye, panjon par aaiye, phir dheere neeche.",
      "कुर्सी पकड़ कर खड़े होइए। एड़ियाँ ऊपर उठाइए, पंजों पर आइए, फिर धीरे नीचे।",
    ),
    unit: "reps",
    count: 6,
    quickCount: 3,
  },
  arm_raise: {
    id: "arm_raise",
    requires: { overhead: true },
    name: b("haath upar uthana", "हाथ ऊपर उठाना"),
    english: "Arm raises",
    instruction: b(
      "Baithe-baithe dono haath saamne se upar uthaiye, phir dheere neeche laiye. Chahein to paani ki botal pakdiye.",
      "बैठे-बैठे दोनों हाथ सामने से ऊपर उठाइए, फिर धीरे नीचे लाइए। चाहें तो पानी की बोतल पकड़िए।",
    ),
    unit: "reps",
    count: 6,
    quickCount: 3,
  },
  deep_breathing: {
    id: "deep_breathing",
    name: b("lambi saans", "लंबी साँस"),
    english: "Deep breathing",
    instruction: b(
      "Aaram se baithiye. Naak se lambi saans lijiye, phir munh se dheere chhodiye.",
      "आराम से बैठिए। नाक से लंबी साँस लीजिए, फिर मुँह से धीरे छोड़िए।",
    ),
    unit: "reps",
    count: 5,
    quickCount: 3,
  },
  shoulder_rolls: {
    id: "shoulder_rolls",
    name: b("kandhe ghumana", "कंधे घुमाना"),
    english: "Shoulder rolls",
    instruction: b(
      "Kandhon ko dheere se peeche ki taraf gol ghumaiye. Gardan dheeli rakhiye.",
      "कंधों को धीरे से पीछे की तरफ़ गोल घुमाइए। गर्दन ढीली रखिए।",
    ),
    unit: "reps",
    count: 5,
    quickCount: 3,
  },
  neck_turns: {
    id: "neck_turns",
    name: b("gardan dheere ghumana", "गर्दन धीरे घुमाना"),
    english: "Slow neck turns",
    instruction: b(
      "Sir ko dheere se daayein dekhiye, phir baayein. Jhatka mat dijiye.",
      "सिर को धीरे से दाएँ देखिए, फिर बाएँ। झटका मत दीजिए।",
    ),
    unit: "reps",
    count: 4,
    quickCount: 2,
  },
  ankle_pumps: {
    id: "ankle_pumps",
    name: b("panja upar-neeche", "पंजा ऊपर-नीचे"),
    english: "Gentle ankle pumps",
    instruction: b(
      "Baithe-baithe panje ko upar kheenchiye, phir neeche. Ghutna bilkul mat hilaiye.",
      "बैठे-बैठे पंजे को ऊपर खींचिए, फिर नीचे। घुटना बिल्कुल मत हिलाइए।",
    ),
    unit: "reps",
    count: 6,
    quickCount: 3,
  },
  finger_spread: {
    id: "finger_spread",
    name: b("ungliyan halke se phailana", "उँगलियाँ हल्के से फैलाना"),
    english: "Gentle finger spread",
    instruction: b(
      "Haath ko mez par seedha rakhiye. Ungliyan halke se phailaiye, phir paas laiye.",
      "हाथ को मेज़ पर सीधा रखिए। उँगलियाँ हल्के से फैलाइए, फिर पास लाइए।",
    ),
    unit: "reps",
    count: 5,
    quickCount: 3,
  },
};

const STANDARD: Record<Condition, string[]> = {
  knee_pain: ["sit_to_stand", "leg_raise", "ankle_circles", "chair_balance"],
  hip_fracture: ["sit_to_stand", "leg_raise", "ankle_circles", "chair_balance"],
  hand_fracture: ["finger_bends", "fist_open_close", "wrist_rotation", "ball_squeeze"],
  back_pain: ["pelvic_tilt", "seated_cat_camel", "side_bend", "wall_stand"],
  general_strength: ["march_in_place", "wall_pushup", "heel_raise", "arm_raise"],
  general_mobility: ["march_in_place", "wall_pushup", "heel_raise", "arm_raise"],
};

const GENTLE_LAST: Record<Condition, string> = {
  knee_pain: "ankle_pumps",
  hip_fracture: "ankle_pumps",
  hand_fracture: "finger_spread",
  back_pain: "pelvic_tilt",
  general_strength: "arm_raise",
  general_mobility: "arm_raise",
};

const SEATED_FALLBACKS = ["ankle_pumps", "leg_raise", "deep_breathing", "shoulder_rolls", "arm_raise", "pelvic_tilt"];

function exerciseAllowed(ex: Exercise, limits: ElderLimits, condition: Condition): boolean {
  if (limits.seatedOnly && ex.requires?.standing) return false;
  if (limits.noOverhead && ex.requires?.overhead) return false;
  if (limits.recentSurgery && ex.contraindications?.includes("hip_precautions")) return false;
  if (limits.kneeReplacement && ex.contraindications?.includes("knee_load")) return false;
  if (condition === "hip_fracture" && ex.contraindications?.includes("hip_precautions")) return false;
  return true;
}

function fillRoutine(ids: string[], limits: ElderLimits, condition: Condition): string[] {
  const picked: string[] = [];
  for (const id of ids) {
    const ex = EXERCISES[id];
    if (ex && exerciseAllowed(ex, limits, condition)) picked.push(id);
  }
  if (picked.length >= 4) return picked.slice(0, 4);
  for (const id of SEATED_FALLBACKS) {
    if (picked.includes(id)) continue;
    const ex = EXERCISES[id];
    if (ex && exerciseAllowed(ex, limits, condition)) picked.push(id);
    if (picked.length >= 4) break;
  }
  return picked.slice(0, 4);
}

export function routineFor(condition: Condition, routine: Routine, limitsInput?: ElderLimits): Exercise[] {
  const limits = limitsInput ?? resolveElderLimits(condition);
  const base =
    routine === "gentle"
      ? ["deep_breathing", "shoulder_rolls", "neck_turns", GENTLE_LAST[condition]]
      : STANDARD[condition];
  return fillRoutine(base, limits, condition).map((id) => EXERCISES[id]);
}

/** Moves removed from the default plan because of limits (for narration). */
export function skippedForLimits(condition: Condition, routine: Routine, limits: ElderLimits): Exercise[] {
  const base =
    routine === "gentle"
      ? ["deep_breathing", "shoulder_rolls", "neck_turns", GENTLE_LAST[condition]]
      : STANDARD[condition];
  const kept = new Set(fillRoutine(base, limits, condition));
  return base.filter((id) => !kept.has(id)).map((id) => EXERCISES[id]).filter(Boolean);
}

export const CONDITION_LABELS: Record<Condition, { hi: string; en: string; bodyPart: Bilingual }> = {
  knee_pain: { hi: "घुटने का दर्द", en: "Knee pain", bodyPart: b("ghutne mein", "घुटने में") },
  hip_fracture: { hi: "कूल्हे की चोट", en: "Hip recovery", bodyPart: b("koolhe mein", "कूल्हे में") },
  back_pain: { hi: "कमर का दर्द", en: "Back pain", bodyPart: b("kamar mein", "कमर में") },
  hand_fracture: { hi: "हाथ का फ्रैक्चर", en: "Hand fracture", bodyPart: b("haath mein", "हाथ में") },
  general_strength: { hi: "सामान्य ताक़त", en: "General strength", bodyPart: b("sharir mein", "शरीर में") },
  general_mobility: { hi: "चाल-चलन", en: "Mobility", bodyPart: b("sharir mein", "शरीर में") },
};

export const COUNT_WORDS: Bilingual[] = [
  b("Ek", "एक"),
  b("Do", "दो"),
  b("Teen", "तीन"),
  b("Chaar", "चार"),
  b("Paanch", "पाँच"),
  b("Chhah", "छह"),
  b("Saat", "सात"),
  b("Aath", "आठ"),
  b("Nau", "नौ"),
  b("Das", "दस"),
  b("Gyarah", "ग्यारह"),
  b("Baarah", "बारह"),
];

export const ORDINALS: Bilingual[] = [
  b("Pehli", "पहली"),
  b("Doosri", "दूसरी"),
  b("Teesri", "तीसरी"),
  b("Aakhri", "आख़िरी"),
];
