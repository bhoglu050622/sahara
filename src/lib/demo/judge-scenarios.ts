import type { Locale } from "@/lib/content/locales";
import type { Condition } from "@/lib/types";
import type { ElderLimits } from "@/lib/types";

export type JudgeLane = "gateway" | "local";

export type JudgeScenarioId = "golden-hindi" | "punjabi-20s" | "red-flag-stop" | "hip-limits";

export interface JudgeScenario {
  id: JudgeScenarioId;
  titleEn: string;
  titleHi: string;
  blurbEn: string;
  blurbHi: string;
  /** Gateway persona query (`persona=` on WSS). */
  gatewayPersona: string;
  callLocale: Locale;
  /** Optional engine overrides for L2 local replay. */
  condition?: Condition;
  limits?: ElderLimits;
  /** Short Punjabi path (~20 s presenter slot). */
  quickOnly?: boolean;
}

export const JUDGE_SCENARIOS: JudgeScenario[] = [
  {
    id: "golden-hindi",
    titleEn: "Normal morning · Hindi",
    titleHi: "सामान्य सुबह · हिंदी",
    blurbEn: "Full consent + gate + four counted moves — about one minute in the browser.",
    blurbHi: "सहमति + गेट + चार कसरतें — ब्राउज़र में लगभग एक मिनट।",
    gatewayPersona: "hi",
    callLocale: "hi",
  },
  {
    id: "punjabi-20s",
    titleEn: "Punjabi · 20 s slice",
    titleHi: "ਪੰਜਾਬੀ · 20 ਸਕਿੰਟ",
    blurbEn: "Short Punjabi opener + gate — enough to hear Gurmukhi STT without burning credits.",
    blurbHi: "ਛੋਟਾ ਪੰਜਾਬੀ ਓਪਨਰ — ਗੁਰਮੁਖੀ STT ਦੀ ਝਲਕ, ਕ੍ਰੈਡਿਟ ਬਚਾ ਕੇ।",
    gatewayPersona: "pa",
    callLocale: "pa",
    quickOnly: true,
  },
  {
    id: "red-flag-stop",
    titleEn: "Red-flag stop",
    titleHi: "सुरक्षा रुकावट",
    blurbEn: "Chest pain mid-call → Tier-1 stop, family alert path (say or tap the symptom).",
    blurbHi: "कसरत के बीच सीने में दर्द → तुरंत रुकावट + परिवार अलर्ट।",
    gatewayPersona: "chest-pain",
    callLocale: "hi",
  },
  {
    id: "hip-limits",
    titleEn: "Hip patient · limits",
    titleHi: "कूल्हे का मरीज़ · सीमाएँ",
    blurbEn: "Structured hip precautions — seated-only moves until clinician sign-off.",
    blurbHi: "कूल्हे की सावधानी — डॉक्टर की मंज़ूरी तक बैठकर ही कसरत।",
    gatewayPersona: "hi",
    callLocale: "hi",
    condition: "hip_fracture",
    limits: {
      seatedOnly: true,
      noOverhead: true,
      recentSurgery: true,
      kneeReplacement: false,
      maxReps: 3,
    },
  },
];

export function judgeScenarioById(id: string): JudgeScenario | undefined {
  return JUDGE_SCENARIOS.find((s) => s.id === id);
}