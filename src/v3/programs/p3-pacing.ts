import { readStore } from "@/lib/server/store";
import type { P3NextSession, P3ProgramPacing } from "@/v3/contracts/p3";
import { DEFAULT_PAIN_RULES } from "@/v3/contracts";

export function computeAdaptivePacing(elderId: string): P3ProgramPacing {
  const data = readStore();
  const pain = (data.painScores ?? []).filter((p) => p.elderId === elderId).slice(-3);
  const calls = (data.calls ?? []).filter((c) => c.elderId === elderId).slice(-5);
  const lastTwoHigh = pain.slice(-2).every((p) => p.score >= 3);
  const hadStop = calls.some((c) => c.stopReason === "keypad_9" || c.stopReason === "red_flag");

  if (lastTwoHigh || hadStop) {
    return {
      paceFactor: 0.75,
      repScale: 0.85,
      reason: lastTwoHigh
        ? "Last two pain scores were 3+ — next session will be gentler."
        : "Recent stop-9 or safety stop — slower reps next time.",
    };
  }
  return {
    paceFactor: 1,
    repScale: 1,
    reason: "Pacing is normal based on recent pain and stops.",
  };
}

export function computeNextSession(elderId: string): P3NextSession | null {
  const data = readStore();
  const ext = data.elderExt?.[elderId];
  const program = data.programs?.find((p) => p.id === ext?.programId);
  if (!program) return null;

  const pacing = computeAdaptivePacing(elderId);
  const moves = program.exercises.map((ex) => ({
    exerciseId: ex.exerciseId,
    reps: Math.max(1, Math.round(ex.reps * pacing.repScale)),
    sets: ex.sets,
  }));
  const pain = (data.painScores ?? []).filter((p) => p.elderId === elderId).slice(-1)[0];
  const clinicianReview =
    Boolean(pain && pain.score >= DEFAULT_PAIN_RULES.slowAt) ||
    program.exercises.some((e) => e.note?.includes("review"));

  return {
    moves,
    reps: moves.reduce((n, m) => n + m.reps * m.sets, 0),
    rationale: `Week ${program.week} ${program.kind.replace(/_/g, " ")} — adjusted for ${pacing.reason}`,
    clinicianReview,
  };
}