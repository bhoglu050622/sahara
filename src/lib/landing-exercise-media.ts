import { EXERCISES } from "@/lib/conversation/exercises";
import { isEnglishUi, isLatinMarketingUi, type UiLocale } from "@/lib/i18n";
import type { MediaAssetId } from "@/lib/media";

export const LANDING_MOVE_IDS = [
  "move-neck-turn",
  "move-shoulder-roll",
  "move-arm-raise",
  "move-seated-march",
  "move-ankle-circles",
  "move-breathing",
  "move-sit-to-stand",
] as const satisfies readonly MediaAssetId[];

const MOVE_EXERCISE: Record<(typeof LANDING_MOVE_IDS)[number], keyof typeof EXERCISES> = {
  "move-neck-turn": "neck_turns",
  "move-shoulder-roll": "shoulder_rolls",
  "move-arm-raise": "arm_raise",
  "move-seated-march": "march_in_place",
  "move-ankle-circles": "ankle_circles",
  "move-breathing": "deep_breathing",
  "move-sit-to-stand": "sit_to_stand",
};

export function landingExerciseCaption(moveId: (typeof LANDING_MOVE_IDS)[number], locale: UiLocale): string {
  const ex = EXERCISES[MOVE_EXERCISE[moveId]];
  if (!ex) return "";
  if (isEnglishUi(locale)) return ex.english;
  if (isLatinMarketingUi(locale)) return ex.name.roman;
  return ex.name.deva;
}