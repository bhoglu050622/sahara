import { routineFor } from "@/lib/conversation/exercises";
import type { Condition, ElderLimits, Routine } from "@/lib/types";
import {
  DEFAULT_PAIN_RULES,
  type CallPlan,
  type CallStepKind,
  type ContextSnapshot,
  type ElderExt,
  type ExerciseDef,
  type ExerciseTag,
  type PainRules,
  type PlannedExercise,
  type PlanAdjustment,
  type Weekday,
} from "@/v3/contracts";
import type { ResolvePlanInput } from "@/v3/contracts/ports";

const DEMO_CALL_TIME = "07:30";
const DEFAULT_MAX_REPS = 12;

export function stubPlanForElder(elderId: string, date: string, programId?: string): CallPlan {
  return resolvePlan({
    elder: { id: elderId, name: "Papa ji" },
    ext: {
      elderId,
      phoneType: "keypad",
      callLang: "hi",
      callDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      city: "Bengaluru",
      screening: { heart: false, fall: false, joint: true },
      observes: [],
      programId,
      medicines: [],
    },
    library: [],
    history: [],
    pain: [],
    date,
  });
}

function weekdayFromDate(date: string): Weekday {
  const days: Weekday[] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const d = new Date(`${date}T12:00:00.000Z`);
  return days[d.getUTCDay()]!;
}

function parseHm(hm: string): number {
  const [h, m] = hm.split(":").map((x) => Number.parseInt(x, 10));
  return (h ?? 0) * 60 + (m ?? 0);
}

function medicineDueWithinWindow(medicineTime: string, callTime = DEMO_CALL_TIME): boolean {
  const med = parseHm(medicineTime);
  const call = parseHm(callTime);
  const diff = Math.abs(med - call);
  return diff <= 180;
}

function conditionFor(ext: ElderExt): Condition {
  if (ext.screening.joint) return "knee_pain";
  return "general_mobility";
}

function limitsFor(ext: ElderExt, tags?: ExerciseTag[]): ElderLimits {
  const seated = ext.screening.heart || ext.screening.fall;
  return {
    seatedOnly: seated || tags?.includes("walking") === true,
    noOverhead: false,
    recentSurgery: false,
    kneeReplacement: ext.screening.joint,
    maxReps: DEFAULT_MAX_REPS,
  };
}

function libById(library: ExerciseDef[]): Map<string, ExerciseDef> {
  return new Map(library.map((e) => [e.id, e]));
}

function assertKnown(id: string, lib: Map<string, ExerciseDef>): ExerciseDef {
  const ex = lib.get(id);
  if (!ex) throw new Error(`Unknown exercise id: ${id}`);
  return ex;
}

function filterByTags(exercises: PlannedExercise[], lib: Map<string, ExerciseDef>, drop: ExerciseTag[]): PlannedExercise[] {
  return exercises.filter((pe) => {
    const def = lib.get(pe.exerciseId);
    if (!def) return true;
    return !drop.some((t) => def.tags.includes(t));
  });
}

function consecutiveFineCalls(history: ResolvePlanInput["history"]): number {
  let n = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const c = history[i]!;
    if (c.phase !== "ended") break;
    if (c.stopReason && ["tired_rest", "pain_cancel", "red_flag", "keypad_9", "voice_stop", "hangup"].includes(c.stopReason)) break;
    if (c.painScore && c.painScore >= 4) break;
    n++;
  }
  return n;
}

function painTrendAlert(pain: ResolvePlanInput["pain"], rules: PainRules, programId?: string): boolean {
  const recent = pain
    .filter((p) => (programId ? p.programId === programId : true))
    .slice(-rules.trendDays);
  if (recent.length < rules.trendDays) return false;
  const avg = recent.reduce((s, p) => s + p.score, 0) / recent.length;
  return avg >= rules.trendAvgAlert;
}

function adaptivePauseExerciseIds(
  pain: ResolvePlanInput["pain"],
  exercises: PlannedExercise[],
): string[] {
  const cutoff = pain.length ? pain[pain.length - 1]!.at.slice(0, 10) : "";
  const threeDay = pain.filter((p) => {
    if (!cutoff) return true;
    const d = p.at.slice(0, 10);
    const base = new Date(`${cutoff}T12:00:00.000Z`).getTime();
    const t = new Date(`${d}T12:00:00.000Z`).getTime();
    return base - t <= 3 * 86_400_000;
  });
  if (!threeDay.some((p) => p.score >= 4)) return [];
  const load = exercises.find((e) => e.exerciseId.includes("step"));
  if (load) return [load.exerciseId];
  return exercises.length ? [exercises[0]!.exerciseId] : [];
}

function buildSteps(input: ResolvePlanInput, opts: {
  firstCall: boolean;
  voiceNote: boolean;
  contextLine: boolean;
  program: boolean;
  medicine: boolean;
  memory: boolean;
}): CallStepKind[] {
  const steps: CallStepKind[] = ["greeting"];
  if (opts.firstCall) steps.push("consent");
  if (opts.voiceNote) steps.push("family_voice_note");
  if (opts.contextLine) steps.push("context_line");
  steps.push(opts.program ? "pain_score" : "feel_check");
  steps.push("exercise");
  if (opts.medicine) steps.push("medicine_check");
  if (opts.memory) steps.push("memory_check");
  steps.push("closing");
  return steps;
}

function adjustmentTri(code: PlanAdjustment["code"], detailEn: string, detailHi: string, detailPa?: string): PlanAdjustment {
  return {
    code,
    detail: { en: detailEn, hi: detailHi, pa: detailPa ?? detailHi },
  };
}

export function applyPain(
  plan: CallPlan,
  score: 1 | 2 | 3 | 4 | 5,
  rules: PainRules = DEFAULT_PAIN_RULES,
  library: ExerciseDef[] = [],
): { plan: CallPlan; changed: boolean } {
  const lib = libById(library.length ? library : fallbackLibrary());
  const adjustments = [...plan.adjustments];
  let exercises = plan.exercises.map((e) => ({ ...e }));
  let changed = false;

  if (score >= rules.cancelAt) {
    exercises = [];
    adjustments.push(
      adjustmentTri("pain_cancel", "Pain too high for exercise today.", "दर्द ज़्यादा है, आज अभ्यास नहीं।"),
    );
    changed = true;
    return { plan: { ...plan, exercises, adjustments }, changed };
  }

  if (score >= rules.slowAt) {
    exercises = exercises
      .map((ex) => {
        const def = lib.get(ex.exerciseId);
        if (!def) return ex;
        const slowTags = rules.skipTagsWhenSlow;
        if (slowTags.some((t) => def.tags.includes(t))) {
          return { ...ex, skipped: "pain_slow" as const };
        }
        return { ...ex, paceFactor: rules.slowFactor };
      })
      .filter((ex) => !ex.skipped);
    adjustments.push(
      adjustmentTri("pain_slow", "Slow pace and skip load-bearing moves.", "धीमी रफ़्तार, भार वाले अभ्यास छोड़े।"),
    );
    changed = true;
  }

  return { plan: { ...plan, exercises, adjustments }, changed };
}

function fallbackLibrary(): ExerciseDef[] {
  const base = (id: string, tags: ExerciseTag[], reps: number): ExerciseDef => ({
    id,
    name: { en: id, hi: id },
    cue: { en: "", hi: "" },
    tags,
    defaultReps: reps,
    kinds: ["post_surgery_knee", "arthritis"],
    reviewNote: "",
  });
  return [
    base("quad_set", ["seated"], 10),
    base("heel_slide", ["seated", "lying"], 8),
    base("step_up", ["standing", "load_bearing"], 6),
    base("arm_raise", ["seated"], 5),
    base("shoulder_rolls", ["seated"], 5),
    base("ankle_circles", ["seated"], 6),
    base("sit_to_stand", ["standing", "load_bearing"], 5),
    base("leg_raise", ["seated"], 6),
    base("chair_balance", ["standing", "balance"], 5),
    base("deep_breathing", ["seated", "breathing"], 5),
    base("neck_turns", ["seated"], 5),
  ];
}

export function resolvePlan(input: ResolvePlanInput): CallPlan {
  const { elder, ext, program, library, history, pain, context, voiceNote, date } = input;
  const mergedLibrary = [...fallbackLibrary()];
  for (const ex of library) {
    const i = mergedLibrary.findIndex((e) => e.id === ex.id);
    if (i >= 0) mergedLibrary[i] = ex;
    else mergedLibrary.push(ex);
  }
  const lib = libById(mergedLibrary);
  const adjustments: PlanAdjustment[] = [];
  const activeProgram = program && ext.programId && program.status === "active" && program.id === ext.programId ? program : undefined;
  const source = activeProgram ? "program" : "general";

  let routine: Routine = "standard";
  let limits = limitsFor(ext);

  if (ext.screening.heart || ext.screening.fall) {
    routine = "gentle";
    limits = { ...limits, seatedOnly: true };
    adjustments.push(adjustmentTri("screening_gentle", "Gentle seated routine for screening.", "स्क्रीनिंग के लिए हल्का बैठकर अभ्यास।"));
  }

  const observesFast = ext.observes.length > 0;
  if (observesFast) {
    routine = "gentle";
    limits = { ...limits, seatedOnly: true };
    adjustments.push(adjustmentTri("fasting_gentle", "Fasting day — gentle, no load.", "उपवास — हल्का अभ्यास, भार नहीं।"));
  }

  if (context?.tempMaxC !== undefined && context.tempMaxC >= 40) {
    routine = "gentle";
    adjustments.push(adjustmentTri("heat_gentle", "Heat day — gentle routine.", "गर्मी — धीमा अभ्यास।"));
  }

  if (context?.aqi !== undefined && context.aqi > 200) {
    limits = { ...limits, seatedOnly: true };
    adjustments.push(adjustmentTri("bad_air_indoor", "Poor air — indoor seated.", "हवा ख़राब — घर में बैठकर।"));
  }

  if (context?.day?.kind === "festival") {
    adjustments.push(adjustmentTri("festival_wish", "Festival greeting.", "त्योहार की बधाई।"));
  }

  const rules = activeProgram?.painRules ?? DEFAULT_PAIN_RULES;
  if (painTrendAlert(pain, rules, activeProgram?.id)) {
    adjustments.push(adjustmentTri("pain_trend_alert", "Pain trend rising.", "दर्द का रुझान बढ़ रहा है।"));
  }

  let exercises: PlannedExercise[] = [];

  if (activeProgram) {
    for (const ex of activeProgram.exercises) {
      assertKnown(ex.exerciseId, lib);
      exercises.push({
        exerciseId: ex.exerciseId,
        reps: ex.reps,
        sets: ex.sets,
        holdSec: ex.holdSec,
        paceFactor: 1,
      });
    }
  } else {
    const condition = conditionFor(ext);
    const rows = routineFor(condition, routine, limits);
  for (const ex of rows) {
      if (!lib.has(ex.id)) continue;
      exercises.push({
        exerciseId: ex.id,
        reps: Math.min(ex.unit === "reps" ? ex.count : 5, limits.maxReps),
        sets: 1,
        holdSec: ex.unit === "seconds" ? ex.count : undefined,
        paceFactor: 1,
      });
    }

    if (consecutiveFineCalls(history) >= 3) {
      exercises = exercises.map((e) => ({
        ...e,
        reps: Math.min(e.reps + 1, limits.maxReps),
      }));
      adjustments.push(adjustmentTri("adaptive_up", "+1 rep after 3 fine calls.", "तीन ठीक कॉल के बाद +1 दोहराव।"));
    }

    const paused = adaptivePauseExerciseIds(pain, exercises);
    if (paused.length) {
      exercises = exercises.map((e) =>
        paused.includes(e.exerciseId) ? { ...e, skipped: "adaptive_pause" as const } : e,
      );
      adjustments.push({
        code: "adaptive_pause",
        detail: { en: "Paused exercise after pain mention.", hi: "दर्द के बाद अभ्यास रोका।" },
        exerciseIds: paused,
      });
    }
  }

  if (context?.aqi !== undefined && context.aqi > 200) {
    exercises = filterByTags(exercises, lib, ["walking", "standing"]);
  }
  if (observesFast) {
    exercises = filterByTags(exercises, lib, ["load_bearing"]);
  }

  exercises = exercises.filter((e) => !e.skipped);

  const firstCall = history.filter((h) => h.phase === "ended").length === 0;
  const medicineIds = ext.medicines
    .filter((m) => medicineDueWithinWindow(m.time))
    .map((m) => m.id);
  const isSunday = weekdayFromDate(date) === "Sun";
  const memoryCheck = isSunday || false;
  const contextLine =
    (context?.aqi !== undefined && context.aqi > 200) ||
    (context?.tempMaxC !== undefined && context.tempMaxC >= 40) ||
    observesFast ||
    context?.day?.kind === "festival";

  const steps = buildSteps(input, {
    firstCall,
    voiceNote: Boolean(voiceNote),
    contextLine,
    program: Boolean(activeProgram),
    medicine: medicineIds.length > 0,
    memory: memoryCheck,
  });

  return {
    id: `plan-${elder.id}-${date}`,
    elderId: elder.id,
    date,
    lang: ext.callLang,
    source,
    programId: activeProgram?.id,
    steps,
    exercises,
    adjustments,
    voiceNoteId: voiceNote?.id,
    medicineIds,
    memoryCheck,
    createdAt: `${date}T04:00:00.000Z`,
  };
}

export function memoryDigitsForPlan(plan: CallPlan): string {
  let h = 0;
  const seed = `${plan.id}:${plan.elderId}:${plan.date}`;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const d1 = (h % 9) + 1;
  const d2 = ((h >> 4) % 9) + 1;
  const d3 = ((h >> 8) % 9) + 1;
  return `${d1}${d2}${d3}`;
}

export function contextPromptId(context?: ContextSnapshot, observesFast?: boolean): string | null {
  if (context?.day?.kind === "festival") return "v3.context.festival";
  if (context?.aqi !== undefined && context.aqi > 200) return "v3.context.bad_air";
  if (context?.tempMaxC !== undefined && context.tempMaxC >= 40) return "v3.context.heat";
  if (observesFast) return "v3.context.fast";
  return null;
}