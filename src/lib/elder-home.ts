import { dateKey } from "@/lib/dates";
import type { SessionRecord } from "@/lib/types";

export function streakDays(sessions: SessionRecord[], today = dateKey(new Date())): number {
  const completed = new Set(
    sessions.filter((s) => s.status === "completed").map((s) => s.date),
  );
  let streak = 0;
  let d = today;
  while (completed.has(d)) {
    streak += 1;
    const dt = new Date(`${d}T12:00:00+05:30`);
    dt.setDate(dt.getDate() - 1);
    d = dateKey(dt);
  }
  return streak;
}

export function todaySession(sessions: SessionRecord[], today = dateKey(new Date())) {
  return sessions.find((s) => s.date === today);
}