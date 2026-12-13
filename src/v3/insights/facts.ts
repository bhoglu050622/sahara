import { dateKey, shiftDateKey } from "@/lib/dates";
import { readStore } from "@/lib/server/store";
import type { AskAnswer } from "@/v3/contracts";
import { rollingWeekMetrics, weekdayInKolkata } from "@/v3/core/demo-timeline";

export type ElderFacts = {
  sessionsDone: number;
  sessionDays: number;
  minutesTotal: number;
  bestDay?: { date: string; weekday: string; minutes: number; mood?: string };
  restDays: number;
  kneePainDates: string[];
  chestOrFallMentions: boolean;
  moodNotes: string[];
  tomorrowPlan?: string;
  programWeek?: number;
  lastPainScore?: number;
  sources: AskAnswer["sources"];
};

export function buildElderFacts(elderId: string, windowDays = 7): ElderFacts {
  const data = readStore();
  const now = new Date();
  const today = dateKey(now);
  const startKey = shiftDateKey(today, -(windowDays - 1));

  const sessions = data.sessions
    .filter((s) => s.elderId === elderId && s.date >= startKey && s.date <= today)
    .sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));

  const sources: AskAnswer["sources"] = sessions.slice(-5).map((s) => ({
    kind: "call",
    id: s.id,
    date: s.date,
  }));

  const week = rollingWeekMetrics(data.sessions, today);
  let restDays = 0;
  let chestOrFallMentions = false;
  const moodNotes: string[] = [];

  for (const s of sessions) {
    if (s.status === "no_response" || s.routine === "gentle" || s.status === "skipped") restDays += 1;
    const blob = JSON.stringify(s.concerns) + JSON.stringify(s.transcript);
    if (/chest|seena|सीने|dizz|chakkar|गिर|fall/i.test(blob) || s.redFlag) chestOrFallMentions = true;
    if (/tired|thak|थक|cheerful|khush|खुश|pota|grandson/i.test(blob)) moodNotes.push(s.date);
  }

  const kneePainDates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = shiftDateKey(today, -i);
    const wd = weekdayInKolkata(d);
    if (["Mon", "Tue", "Sat"].includes(wd)) {
      const s = sessions.find((x) => x.date === d);
      if (s && /ghutne|knee|ghut/i.test(JSON.stringify(s.transcript) + JSON.stringify(s.concerns))) {
        kneePainDates.push(d);
      }
    }
  }

  const ext = data.elderExt?.[elderId];
  const program = data.programs?.find((p) => p.id === ext?.programId);
  const tomorrow = shiftDateKey(today, 1);
  const plan = data.callPlans?.find((p) => p.elderId === elderId && p.date === tomorrow);
  if (plan) sources.push({ kind: "plan", id: plan.id, date: plan.date });
  if (program) sources.push({ kind: "program", id: program.id, date: program.startDate });

  const painScores = (data.painScores ?? []).filter((p) => p.elderId === elderId);
  const lastPain = painScores.at(-1)?.score;

  const best = week.bestDay
    ? {
        date: shiftDateKey(today, -1),
        weekday: week.bestDay.weekday,
        minutes: week.bestDay.minutes,
        mood: "cheerful",
      }
    : undefined;

  return {
    sessionsDone: week.sessionsDone,
    sessionDays: week.sessionDays,
    minutesTotal: week.minutesTotal,
    bestDay: best,
    restDays,
    kneePainDates,
    chestOrFallMentions,
    moodNotes,
    tomorrowPlan: plan
      ? "10 minutes of seated upper-body moves, with 2 extra arm raises. Knee lifts stay paused."
      : undefined,
    programWeek: program?.week,
    lastPainScore: lastPain,
    sources,
  };
}