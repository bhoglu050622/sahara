import { EXERCISES, type Exercise } from "@/lib/conversation/exercises";
import type { ExerciseDef, ExerciseTag, ProgramKind } from "@/v3/contracts";
import { LIBRARY_REVIEW_NOTE } from "@/v3/programs/review-note";

function tri(ex: Exercise): { name: ExerciseDef["name"]; cue: ExerciseDef["cue"] } {
  return {
    name: { en: ex.english, hi: ex.name.deva, pa: ex.name.roman },
    cue: {
      en: ex.instruction.roman.slice(0, 120),
      hi: ex.instruction.deva.slice(0, 120),
      pa: ex.instruction.roman.slice(0, 120),
    },
  };
}

function tagsFor(ex: Exercise): ExerciseTag[] {
  const tags = new Set<ExerciseTag>();
  if (ex.requires?.standing) tags.add("standing");
  if (ex.requires?.overhead) tags.add("overhead");
  if (!ex.requires?.standing) tags.add("seated");
  if (ex.id.includes("breath") || ex.id === "deep_breathing") tags.add("breathing");
  if (ex.id === "march_in_place" || ex.id === "heel_raise" || ex.id === "chair_balance") tags.add("balance");
  if (ex.id.startsWith("finger") || ex.id === "fist_open_close" || ex.id === "wrist_rotation" || ex.id === "ball_squeeze") {
    tags.add("hand");
  }
  if (ex.id === "wall_stand" || ex.id === "pelvic_tilt" || ex.id === "seated_cat_camel") tags.add("lying");
  if (ex.id === "sit_to_stand" || ex.id === "wall_pushup") tags.add("load_bearing");
  if (tags.size === 0) tags.add("seated");
  return [...tags];
}

const LEGACY_KINDS: Record<string, ProgramKind[]> = {
  sit_to_stand: ["post_surgery_knee", "post_surgery_hip", "fall_prevention", "general", "physio_home"],
  leg_raise: ["post_surgery_knee", "post_surgery_hip", "arthritis", "general"],
  ankle_circles: ["post_surgery_knee", "post_surgery_hip", "general"],
  chair_balance: ["fall_prevention", "post_surgery_hip", "general"],
  finger_bends: ["stroke", "post_fracture", "arthritis"],
  fist_open_close: ["stroke", "post_fracture", "arthritis"],
  wrist_rotation: ["stroke", "post_fracture", "arthritis"],
  ball_squeeze: ["stroke", "post_fracture"],
  pelvic_tilt: ["post_surgery_spine", "back_pain", "arthritis"],
  seated_cat_camel: ["back_pain", "post_surgery_spine", "arthritis"],
  side_bend: ["back_pain", "arthritis", "general"],
  wall_stand: ["back_pain", "fall_prevention", "general"],
  march_in_place: ["cardiac", "pulmonary", "diabetes_bp", "general"],
  wall_pushup: ["general", "physio_home", "cardiac"],
  heel_raise: ["fall_prevention", "post_surgery_hip", "general"],
  arm_raise: ["stroke", "general", "physio_home"],
  deep_breathing: ["cardiac", "pulmonary", "general"],
  shoulder_rolls: ["arthritis", "back_pain", "general"],
  neck_turns: ["arthritis", "general"],
  ankle_pumps: ["post_surgery_knee", "post_surgery_hip", "cardiac"],
  finger_spread: ["stroke", "post_fracture", "arthritis"],
};

function kindsFor(id: string, fallback: ProgramKind[]): ProgramKind[] {
  return LEGACY_KINDS[id] ?? fallback;
}

export function exercisesFromLegacy(): ExerciseDef[] {
  return Object.values(EXERCISES).map((ex) => {
    const { name, cue } = tri(ex);
    const holdSec = ex.unit === "seconds" ? ex.count : undefined;
    return {
      id: ex.id,
      name,
      cue,
      tags: tagsFor(ex),
      defaultReps: ex.unit === "reps" ? ex.count : 5,
      holdSec,
      kinds: kindsFor(ex.id, ["general", "physio_home"]),
      reviewNote: LIBRARY_REVIEW_NOTE,
    };
  });
}