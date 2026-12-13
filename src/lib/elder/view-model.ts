import { familySeed } from "@/lib/family/view-model";

/** The same preview morning, with Hindi-first elder copy. */
export const elderSeed = {
  name: "श्याम सुंदर प्रसाद",
  greeting: "नमस्ते, पापा जी",
  callTime: familySeed.callTime,
  exercises: familySeed.exercises,
  streak: familySeed.streak,
  painTrend: familySeed.painTrend,
  physio: familySeed.physio,
} as const;
