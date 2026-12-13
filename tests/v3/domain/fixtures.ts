import { DEFAULT_PAIN_RULES, type CallPlan, type ElderExt, type Program } from "@/v3/contracts";
import type { ResolvePlanInput } from "@/v3/contracts/ports";
import { resolvePlan } from "@/v3/domain/plan";
import { EXERCISE_LIBRARY } from "@/v3/programs/library";

export const DEMO_ELDER_ID = "demo-elder-papa-ji";
export const DEMO_DATE = "2026-12-11";
export const DEMO_DATE_SUN = "2026-12-13";

export function baseExt(overrides: Partial<ElderExt> = {}): ElderExt {
  return {
    elderId: DEMO_ELDER_ID,
    phoneType: "keypad",
    callLang: "hi",
    callDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    city: "Bengaluru",
    screening: { heart: false, fall: false, joint: true },
    observes: [],
    medicines: [],
    ...overrides,
  };
}

export function demoProgram(): Program {
  return {
    id: "prog-knee-papaji",
    elderId: DEMO_ELDER_ID,
    clinicianId: "clin-neha",
    kind: "post_surgery_knee",
    title: { en: "Knee plan", hi: "Ghutna plan" },
    week: 3,
    totalWeeks: 6,
    exercises: [
      { exerciseId: "quad_set", reps: 3, sets: 1, holdSec: 5 },
      { exerciseId: "heel_slide", reps: 3, sets: 1 },
      { exerciseId: "step_up", reps: 3, sets: 1 },
    ],
    painRules: DEFAULT_PAIN_RULES,
    startDate: "2026-11-01",
    status: "active",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

export function resolveInput(overrides: Partial<ResolvePlanInput> = {}): ResolvePlanInput {
  return {
    elder: { id: DEMO_ELDER_ID, name: "Papa ji" },
    ext: baseExt(),
    library: EXERCISE_LIBRARY,
    history: [],
    pain: [],
    date: DEMO_DATE,
    ...overrides,
  };
}

const RETURNING_HISTORY = [
  {
    id: "prev-1",
    elderId: DEMO_ELDER_ID,
    carrier: "fake" as const,
    planId: "plan-prev",
    phase: "ended" as const,
    startedAt: "2026-12-10T02:00:00.000Z",
    reason: "scheduled" as const,
  },
];

export function minimalGeneralPlan(lang: "hi" | "pa" | "en" = "hi"): CallPlan {
  return resolvePlan(resolveInput({ ext: baseExt({ callLang: lang }), history: RETURNING_HISTORY }));
}

export function returningHistory() {
  return [...RETURNING_HISTORY];
}