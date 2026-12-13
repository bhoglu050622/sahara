import { z } from "zod";
import {
  DEFAULT_PAIN_RULES,
  type ExerciseTag,
  type PainRules,
  type ProgramExercise,
  type ProgramKind,
} from "@/v3/contracts";
import { libraryIds } from "@/v3/programs/library";

const ids = libraryIds();

const programKind = z.enum([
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
] as const satisfies readonly ProgramKind[]);

const painRulesSchema = z
  .object({
    slowAt: z.number().int().min(1).max(5),
    cancelAt: z.number().int().min(1).max(5),
    slowFactor: z.number().min(0.1).max(1),
    skipTagsWhenSlow: z.array(
      z.enum([
        "seated",
        "standing",
        "load_bearing",
        "balance",
        "breathing",
        "walking",
        "hand",
        "speech",
        "overhead",
        "lying",
      ] as const satisfies readonly ExerciseTag[]),
    ),
    trendAvgAlert: z.number().min(1).max(5),
    trendDays: z.number().int().min(1).max(14),
  })
  .optional();

const exerciseSchema = z
  .object({
    exerciseId: z.string().refine((id) => ids.has(id), { message: "Unknown exercise id" }),
    reps: z.number().int().min(1).max(30),
    sets: z.number().int().min(1).max(5),
    holdSec: z.number().int().min(0).max(60).optional(),
    side: z.enum(["left", "right", "both"]).optional(),
    minReps: z.number().int().min(1).max(30).optional(),
    note: z.string().max(500).optional(),
  })
  .superRefine((ex, ctx) => {
    if (ex.minReps !== undefined && ex.minReps > ex.reps) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "minReps must be ≤ reps" });
    }
  });

export const ProgramCreateSchema = z.object({
  elderId: z.string().min(1),
  clinicianId: z.string().min(1),
  kind: programKind,
  title: z.object({ en: z.string(), hi: z.string(), pa: z.string().optional() }),
  week: z.number().int().min(1).max(52),
  totalWeeks: z.number().int().min(1).max(52),
  exercises: z.array(exerciseSchema).min(1),
  painRules: painRulesSchema,
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["active", "paused", "done"]).optional(),
});

export const ProgramPatchSchema = ProgramCreateSchema.partial().extend({
  exercises: z.array(exerciseSchema).min(1).optional(),
});

export function normalizePainRules(raw?: Partial<PainRules>): PainRules {
  if (!raw) return DEFAULT_PAIN_RULES;
  return { ...DEFAULT_PAIN_RULES, ...raw };
}

export function normalizeExercises(exercises: ProgramExercise[]): ProgramExercise[] {
  return exercises.map((ex) => ({
    ...ex,
    minReps: ex.minReps ?? Math.min(ex.reps, 8),
  }));
}

export function applyRepsPatch(existing: ProgramExercise[], patch: ProgramExercise[]): ProgramExercise[] {
  return patch.map((ex) => {
    const prev = existing.find((p) => p.exerciseId === ex.exerciseId);
    const minReps = ex.minReps ?? prev?.minReps ?? Math.min(ex.reps, 8);
    return { ...ex, minReps: Math.min(minReps, ex.reps) };
  });
}