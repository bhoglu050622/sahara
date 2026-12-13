import { DEMO_IDS } from "@/lib/auth/constants";
import { dateKey, shiftDateKey } from "@/lib/dates";
import { readStore } from "@/lib/server/store";
import type { P3PainDay, P3WeekStats } from "@/v3/contracts/p3";
import { rollingWeekMetrics, weekdayInKolkata } from "@/v3/core/demo-timeline";
import { demoNow } from "@/v3/core/demo-clock";

/** Pain scores for offsets −13…0 (oldest → today); matches P3 story brief. */
export const P3_PAIN_SERIES_14 = [4, 4, 3, 4, 3, 3, 3, 2, 3, 2, 2, 2, 1, 2] as const;

export function buildSeries14(elderId: string, now = demoNow()): P3PainDay[] {
  const today = dateKey(now);
  const sessions = readStore().sessions.filter((s) => s.elderId === elderId);
  const out: P3PainDay[] = [];

  for (let idx = 0; idx < 14; idx++) {
    const offset = idx - 13;
    const date = shiftDateKey(today, offset);
    const spec = sessions.find((s) => s.date === date);
    const minutes =
      spec && spec.status === "completed"
        ? Math.max(0, Math.round((Date.parse(spec.endedAt) - Date.parse(spec.startedAt)) / 60_000))
        : 0;
    const painScore = elderId === DEMO_IDS.elder ? P3_PAIN_SERIES_14[idx] : undefined;
    out.push({
      date,
      painScore,
      minutes,
      status: spec?.status ?? "no_data",
      weekday: weekdayInKolkata(date),
    });
  }
  return out;
}

export function buildWeekStats(elderId: string, now = demoNow()): P3WeekStats {
  const today = dateKey(now);
  const week = rollingWeekMetrics(readStore().sessions, today);
  let restDays = 0;
  for (let i = 6; i >= 0; i--) {
    const date = shiftDateKey(today, -i);
    const s = readStore().sessions.find((x) => x.elderId === elderId && x.date === date);
    if (s && (s.status === "skipped" || s.routine === "gentle")) restDays += 1;
  }
  return {
    morningsDone: week.sessionsDone,
    morningsTotal: 7,
    totalMinutes: week.minutesTotal,
    bestDay: week.bestDay,
    restDays,
    adherenceLabel: `${week.sessionsDone} of 7 mornings · ${week.minutesTotal} min`,
  };
}