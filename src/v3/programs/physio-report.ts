import type { AdjustmentCode, PhysioReport, Program } from "@/v3/contracts";
import type { StoreData } from "@/lib/types";
import { dateKey } from "@/lib/dates";

export const PHYSIO_REPORT_SEED = {
  week: 3,
  sessions: 3,
  repsDone: 52,
  holdsDone: 10,
  painTrend: [2, 3, 4, 3, 2, 0, 0] as number[],
  painScoreOnDayIndex: 2,
  skippedExerciseId: "step_up",
  skipReason: "pain_slow" as AdjustmentCode,
} as const;

function weekWindow(program: Program, week: number): { start: string; end: string } {
  const base = new Date(`${program.startDate}T12:00:00.000Z`);
  const start = new Date(base);
  start.setUTCDate(start.getUTCDate() + (week - 1) * 7);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return { start: dateKey(start), end: dateKey(end) };
}

function inRange(iso: string, start: string, end: string): boolean {
  const d = iso.slice(0, 10);
  return d >= start && d <= end;
}

export function buildPhysioReport(data: StoreData, program: Program, week: number): PhysioReport {
  const { start, end } = weekWindow(program, week);
  const programId = program.id;
  const elderId = program.elderId;

  let calls = (data.calls ?? []).filter(
    (c) => c.elderId === elderId && inRange(c.startedAt, start, end) && c.phase === "ended",
  );
  const seeded = calls.filter((c) => c.id.startsWith("e-seed-call"));
  if (seeded.length > 0) calls = seeded;
  const painScores = (data.painScores ?? []).filter(
    (p) => p.programId === programId && p.elderId === elderId && inRange(p.at, start, end),
  );
  const events = (data.callEvents ?? []).filter((e) => e.elderId === elderId);

  const painByDay = new Map<string, number>();
  for (const p of painScores) {
    painByDay.set(p.at.slice(0, 10), p.score);
  }

  const painTrend: number[] = [];
  const cursor = new Date(`${start}T12:00:00.000Z`);
  for (let i = 0; i < 7; i++) {
    const key = dateKey(cursor);
    painTrend.push(painByDay.get(key) ?? 0);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  let repsDone = 0;
  let holdsDone = 0;
  const skipped: PhysioReport["skipped"] = [];
  const callIds = new Set(calls.map((c) => c.id));
  for (const ev of events) {
    if (!callIds.has(ev.callId)) continue;
    if (ev.kind === "step.completed" && ev.data?.exerciseId) {
      if (ev.data.holdSec) holdsDone += 1;
      else repsDone += Number(ev.data.reps ?? 1);
    }
    if (ev.kind === "plan.adjusted" && ev.data?.exerciseIds) {
      const reason = String(ev.data.code ?? "pain_slow") as AdjustmentCode;
      for (const exerciseId of ev.data.exerciseIds as string[]) {
        skipped.push({ exerciseId, reason });
      }
    }
  }

  const notes = (data.clinicianNotes ?? [])
    .filter((n) => n.programId === programId && inRange(n.createdAt, start, end))
    .map((n) => n.text);

  return {
    id: `report-${programId}-w${week}`,
    programId,
    week,
    sessions: calls.length,
    repsDone,
    holdsDone,
    painTrend,
    skipped,
    notes,
    createdAt: new Date().toISOString(),
  };
}

export function reportToCsv(report: PhysioReport): string {
  const header = "field,value";
  const rows = [
    `week,${report.week}`,
    `sessions,${report.sessions}`,
    `repsDone,${report.repsDone}`,
    `holdsDone,${report.holdsDone}`,
    `painTrend,"${report.painTrend.join("|")}"`,
    `skipped,"${report.skipped.map((s) => `${s.exerciseId}:${s.reason}`).join("|")}"`,
    `notes,"${report.notes.join(" / ").replace(/"/g, "'")}"`,
  ];
  return [header, ...rows].join("\n");
}

export function reportToHtml(report: PhysioReport, program: Program): string {
  const painCells = report.painTrend.map((p) => `<td>${p || "—"}</td>`).join("");
  const skipped =
    report.skipped.length === 0
      ? "<p>None</p>"
      : `<ul>${report.skipped.map((s) => `<li>${s.exerciseId} (${s.reason})</li>`).join("")}</ul>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Physio report — week ${report.week}</title>
  <link rel="stylesheet" href="/shared/tokens.css" />
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; color: var(--ink, #1a1a1a); }
    h1 { font-size: 1.25rem; }
    table { border-collapse: collapse; margin: 1rem 0; }
    th, td { border: 1px solid #ccc; padding: 0.35rem 0.6rem; text-align: center; }
  </style>
</head>
<body>
  <h1>${program.title.en} — week ${report.week} of ${program.totalWeeks}</h1>
  <p>Sahara exercise coach summary — not a medical report.</p>
  <p><strong>Sessions:</strong> ${report.sessions} · <strong>Reps logged:</strong> ${report.repsDone} · <strong>Holds:</strong> ${report.holdsDone}</p>
  <h2>Pain scores (Mon–Sun)</h2>
  <table><thead><tr>${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<th>${d}</th>`).join("")}</tr></thead><tbody><tr>${painCells}</tr></tbody></table>
  <h2>Skipped exercises</h2>
  ${skipped}
  <h2>Clinician notes</h2>
  <p>${report.notes.length ? report.notes.map((n) => n.replace(/</g, "&lt;")).join("<br/>") : "—"}</p>
</body>
</html>`;
}