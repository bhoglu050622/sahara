import type { ExerciseDef, ProgramKind } from "@/v3/contracts";
import { EXTRA_EXERCISES, attachMissingKinds } from "@/v3/programs/extra-exercises";
import { exercisesFromLegacy } from "@/v3/programs/legacy-map";
import { LIBRARY_REVIEW_NOTE } from "@/v3/programs/review-note";

function dedupeById(items: ExerciseDef[]): ExerciseDef[] {
  const map = new Map<string, ExerciseDef>();
  for (const ex of items) map.set(ex.id, ex);
  return [...map.values()];
}

const built = attachMissingKinds(dedupeById([...exercisesFromLegacy(), ...EXTRA_EXERCISES]));

export const EXERCISE_LIBRARY: ExerciseDef[] = built;

export const LIBRARY_LABEL = LIBRARY_REVIEW_NOTE;

export function libraryIds(): Set<string> {
  return new Set(EXERCISE_LIBRARY.map((e) => e.id));
}

export function exerciseById(id: string): ExerciseDef | undefined {
  return EXERCISE_LIBRARY.find((e) => e.id === id);
}

export const PROGRAM_KINDS: ProgramKind[] = [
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