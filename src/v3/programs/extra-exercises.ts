import type { ExerciseDef, ProgramKind } from "@/v3/contracts";
import { LIBRARY_REVIEW_NOTE } from "@/v3/programs/review-note";

type Def = Omit<ExerciseDef, "reviewNote">;

const R = LIBRARY_REVIEW_NOTE;

const extras: Def[] = [
  {
    id: "quad_set",
    name: { en: "Quad sets", hi: "जाँघ कसना", pa: "Jangh kasna" },
    cue: { en: "Tighten the thigh, hold, then relax.", hi: "जाँघ कसें, रोकें, फिर ढीला छोड़ें.", pa: "Jangh kasso, roko, fir dheela chhodo." },
    tags: ["seated"],
    defaultReps: 10,
    holdSec: 5,
    kinds: ["post_surgery_knee", "post_surgery_hip", "arthritis", "physio_home"],
  },
  {
    id: "heel_slide",
    name: { en: "Heel slides", hi: "एड़ी स्लाइड", pa: "Aedi slide" },
    cue: { en: "Slide your heel along the floor.", hi: "एड़ी फ़र्श पर स्लाइड करें.", pa: "Aedi floor te slide karo." },
    tags: ["seated", "lying"],
    defaultReps: 8,
    kinds: ["post_surgery_knee", "post_surgery_hip", "physio_home"],
  },
  {
    id: "step_up",
    name: { en: "Step-ups", hi: "स्टेप-अप", pa: "Step-up" },
    cue: { en: "Step up slowly, one foot at a time.", hi: "धीरे-धीरे एक पैर से स्टेप अप करें.", pa: "Dheere ik pair naal step up karo." },
    tags: ["standing", "load_bearing"],
    defaultReps: 6,
    kinds: ["post_surgery_knee", "post_surgery_hip", "fall_prevention", "physio_home"],
  },
  {
    id: "straight_leg_raise",
    name: { en: "Straight-leg raise", hi: "सीधा पैर उठाना", pa: "Seedha pair chukna" },
    cue: { en: "Lift one straight leg, lower slowly.", hi: "एक सीधा पैर उठाएँ, धीरे नीचे लाएँ.", pa: "Ik seedha pair chukho, dheere thalle lao." },
    tags: ["lying", "seated"],
    defaultReps: 8,
    kinds: ["post_surgery_knee", "post_surgery_hip", "physio_home"],
  },
  {
    id: "mini_squat_chair",
    name: { en: "Mini squats with chair", hi: "कुर्सी से हल्की स्क्वाट", pa: "Kursi naal halki squat" },
    cue: { en: "Hold the chair, bend knees slightly, stand back up.", hi: "कुर्सी पकड़ें, घुटने हल्का मोड़ें, खड़े हो जाएँ.", pa: "Kursi pakad ke ghutne halka modo, khade ho jao." },
    tags: ["standing", "load_bearing", "balance"],
    defaultReps: 6,
    kinds: ["post_surgery_knee", "post_surgery_hip", "fall_prevention", "physio_home"],
  },
  {
    id: "knee_rocks_lying",
    name: { en: "Gentle knee rocks lying", hi: "लेटकर घुटने हिलाना", pa: "Let ke ghutne hilana" },
    cue: { en: "Lying down, roll knees side to side gently.", hi: "लेटकर घुटनों को धीरे दाएँ-बाएँ करें.", pa: "Let ke ghutne dheere daye-baye karo." },
    tags: ["lying"],
    defaultReps: 8,
    kinds: ["post_surgery_spine", "back_pain", "physio_home"],
  },
  {
    id: "assisted_arm_raise",
    name: { en: "Assisted arm raise", hi: "सहायता से हाथ उठाना", pa: "Madad naal hath chukna" },
    cue: { en: "Use the other hand to help lift your arm.", hi: "दूसरे हाथ से मदद लेकर हाथ उठाएँ.", pa: "Doje hath naal madad le ke hath chukho." },
    tags: ["hand", "seated"],
    defaultReps: 6,
    kinds: ["stroke", "post_fracture", "physio_home"],
  },
  {
    id: "hand_squeeze",
    name: { en: "Hand squeeze", hi: "हाथ दबाना", pa: "Hath dabana" },
    cue: { en: "Squeeze a soft ball or towel, then release.", hi: "नरम गेंद या तौलिया दबाएँ, फिर छोड़ें.", pa: "Naram ball dabao, phir chhado." },
    tags: ["hand", "seated"],
    defaultReps: 8,
    kinds: ["stroke", "post_fracture", "arthritis"],
  },
  {
    id: "finger_taps",
    name: { en: "Finger taps", hi: "उँगलियाँ टैप करना", pa: "Unglian tap karna" },
    cue: { en: "Tap each finger to your thumb, slowly.", hi: "हर उँगली को अंगूठे से धीरे टैप करें.", pa: "Har ungli thumb te dheere tap karo." },
    tags: ["hand", "seated"],
    defaultReps: 5,
    kinds: ["stroke", "post_fracture", "arthritis"],
  },
  {
    id: "speech_repeat_line",
    name: { en: "Speech practice line", hi: "बोलने की अभ्यास पंक्ति", pa: "Bol di abhyas line" },
    cue: {
      en: "Repeat after me: Today I did my gentle moves.",
      hi: "मेरे बाद दोहराएँ: आज मैंने हल्की कसरत की।",
      pa: "Mere baad dohrao: aaj maine halki kasrat kiti.",
    },
    tags: ["speech", "seated"],
    defaultReps: 3,
    kinds: ["stroke", "physio_home", "general"],
  },
  {
    id: "side_steps",
    name: { en: "Side steps", hi: "बगल में कदम", pa: "Bagal vich kadam" },
    cue: { en: "Hold the chair, step to the side and back.", hi: "कुर्सी पकड़ें, बगल में कदम रखें और वापस आएँ.", pa: "Kursi pakad ke bagal vich kadam rakho." },
    tags: ["standing", "balance"],
    defaultReps: 6,
    kinds: ["fall_prevention", "post_surgery_hip", "general"],
  },
  {
    id: "paced_breathing",
    name: { en: "Paced breathing", hi: "रफ़्तार वाली साँस", pa: "Raftar wali saans" },
    cue: { en: "Breathe in for four counts, out for four.", hi: "चार गिनती अंदर, चार बाहर साँस लें.", pa: "Char ginti andar, char baahar saans." },
    tags: ["breathing", "seated"],
    defaultReps: 5,
    holdSec: 4,
    kinds: ["cardiac", "pulmonary", "general"],
  },
  {
    id: "pursed_lip_breathing",
    name: { en: "Pursed-lip breathing", hi: "होंठ सिकोड़कर साँस", pa: "Honth sikod ke saans" },
    cue: { en: "Purse lips and breathe out slowly.", hi: "होंठ सिकोड़कर धीरे साँस छोड़ें.", pa: "Honth sikod ke dheere saans chhado." },
    tags: ["breathing", "seated"],
    defaultReps: 5,
    kinds: ["cardiac", "pulmonary", "physio_home"],
  },
  {
    id: "indoor_walk",
    name: { en: "Timed indoor walk", hi: "घर में चलना", pa: "Ghar vich chalna" },
    cue: { en: "Walk indoors at an easy pace you can talk.", hi: "ऐसी रफ़्तार से चलें जिस पर बात कर सकें.", pa: "Aisi raftar naal chalo jis te gal kar sako." },
    tags: ["walking", "standing"],
    defaultReps: 1,
    holdSec: 120,
    kinds: ["cardiac", "pulmonary", "diabetes_bp"],
  },
  {
    id: "walk_nudge",
    name: { en: "Short walk nudge", hi: "थोड़ी सैर", pa: "Thodi sair" },
    cue: { en: "Take a short easy walk if you feel up to it.", hi: "अगर ठीक लगे तो थोड़ी आसान सैर करें.", pa: "Jekar theek lage ta thodi aasaan sair karo." },
    tags: ["walking"],
    defaultReps: 1,
    kinds: ["diabetes_bp", "general", "cardiac"],
  },
  {
    id: "shoulder_rom",
    name: { en: "Shoulder circles", hi: "कंधे घुमाना", pa: "Kandhe gumana" },
    cue: { en: "Roll shoulders forward and back gently.", hi: "कंधों को आगे-पीछे धीरे घुमाएँ.", pa: "Kandhe aage-peechhe dheere ghumao." },
    tags: ["seated", "overhead"],
    defaultReps: 6,
    kinds: ["arthritis", "back_pain", "post_fracture"],
  },
  {
    id: "hip_rom",
    name: { en: "Hip range of motion", hi: "कूल्हे हिलाना", pa: "Koolha hilana" },
    cue: { en: "Seated, move one knee up and down gently.", hi: "बैठकर एक घुटने को धीरे ऊपर-नीचे करें.", pa: "Baithe ik ghutne nu dheere upar-neeche karo." },
    tags: ["seated"],
    defaultReps: 6,
    kinds: ["arthritis", "post_surgery_hip", "post_fracture"],
  },
  {
    id: "wrist_rom",
    name: { en: "Wrist range of motion", hi: "कलाई हिलाना", pa: "Kalai hilana" },
    cue: { en: "Bend wrist up and down slowly.", hi: "कलाई को ऊपर-नीचे धीरे मोड़ें.", pa: "Kalai upar-neeche dheere modo." },
    tags: ["hand", "seated"],
    defaultReps: 6,
    kinds: ["arthritis", "post_fracture", "stroke"],
  },
  {
    id: "post_fracture_march",
    name: { en: "Seated marching", hi: "बैठकर कदम", pa: "Baithe kadam" },
    cue: { en: "March feet in place while seated.", hi: "बैठे ही जगह पर कदम मारें.", pa: "Baithe hi jagah te kadam maro." },
    tags: ["seated"],
    defaultReps: 8,
    kinds: ["post_fracture", "general", "physio_home"],
  },
];

export const EXTRA_EXERCISES: ExerciseDef[] = extras.map((e) => ({ ...e, reviewNote: R }));

const ALL_KINDS: ProgramKind[] = [
  "general",
  "physio_home",
  "post_fracture",
  "post_surgery_knee",
  "post_surgery_hip",
  "post_surgery_spine",
  "stroke",
  "fall_prevention",
  "arthritis",
  "back_pain",
  "cardiac",
  "pulmonary",
  "diabetes_bp",
];

/** Ensure every program kind appears on at least three library moves. */
export function attachMissingKinds(library: ExerciseDef[]): ExerciseDef[] {
  const byKind = new Map<ProgramKind, number>();
  for (const k of ALL_KINDS) byKind.set(k, 0);
  for (const ex of library) {
    for (const k of ex.kinds) byKind.set(k, (byKind.get(k) ?? 0) + 1);
  }
  const patched = library.map((ex) => ({ ...ex, kinds: [...ex.kinds] }));
  const need = [...byKind.entries()].filter(([, n]) => n < 3).map(([k]) => k);
  let i = 0;
  for (const kind of need) {
    while ((byKind.get(kind) ?? 0) < 3 && i < patched.length) {
      const ex = patched[i]!;
      if (!ex.kinds.includes(kind)) {
        ex.kinds.push(kind);
        byKind.set(kind, (byKind.get(kind) ?? 0) + 1);
      }
      i += 1;
    }
  }
  return patched;
}