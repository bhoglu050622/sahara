import { dateKey, shiftDateKey } from "@/lib/dates";
import { PAIN_LABEL } from "@/lib/summary";
import type { Alert, SessionRecord } from "@/lib/types";

export function computeStats(sessions: SessionRecord[], alerts: Alert[], today = dateKey()) {
  const completedDays = new Set(sessions.filter((s) => s.status === "completed").map((s) => s.date));
  let weekDone = 0;
  for (let i = 0; i < 7; i++) if (completedDays.has(shiftDateKey(today, -i))) weekDone++;
  let streak = 0;
  let cursor = completedDays.has(today) ? today : shiftDateKey(today, -1);
  while (completedDays.has(cursor)) {
    streak++;
    cursor = shiftDateKey(cursor, -1);
  }
  const withPain = sessions
    .filter((s) => s.status === "completed" && s.painBefore && s.painAfter)
    .slice(0, 7);
  const avgDrop = withPain.length
    ? withPain.reduce((sum, s) => sum + PAIN_LABEL[s.painBefore!].score - PAIN_LABEL[s.painAfter!].score, 0) / withPain.length
    : null;
  const openAlerts = alerts.filter((a) => !a.acknowledged).length;
  return { weekDone, streak, avgDrop, openAlerts };
}
