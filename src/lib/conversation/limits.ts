import type { Condition } from "@/lib/types";
import type { ElderLimits } from "@/lib/types";

export function defaultElderLimits(condition: Condition): ElderLimits {
  const seatedOnly = condition === "hip_fracture";
  return {
    seatedOnly,
    noOverhead: false,
    recentSurgery: condition === "hip_fracture" || condition === "hand_fracture",
    kneeReplacement: false,
    maxReps: 8,
  };
}

export function resolveElderLimits(condition: Condition, limits?: ElderLimits): ElderLimits {
  const defaults = defaultElderLimits(condition);
  return {
    seatedOnly: limits?.seatedOnly ?? defaults.seatedOnly,
    noOverhead: limits?.noOverhead ?? defaults.noOverhead,
    recentSurgery: limits?.recentSurgery ?? defaults.recentSurgery,
    kneeReplacement: limits?.kneeReplacement ?? defaults.kneeReplacement,
    maxReps: limits?.maxReps ?? defaults.maxReps,
  };
}