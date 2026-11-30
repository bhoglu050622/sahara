import { dateKey, shiftDateKey } from "@/lib/dates";
import type { SessionRecord } from "@/lib/types";

/**
 * Consecutive days with a completed session. Today only counts once it is done, so a
 * streak earned up to yesterday still shows in the morning before the call (same rule
 * as the family dashboard).
 */
export function streakDays(sessions: SessionRecord[], today = dateKey(new Date())): number {
  const completed = new Set(sessions.filter((s) => s.status === "completed").map((s) => s.date));
  let streak = 0;
  let d = completed.has(today) ? today : shiftDateKey(today, -1);
  while (completed.has(d)) {
    streak += 1;
    d = shiftDateKey(d, -1);
  }
  return streak;
}

/** Today's most recent session (sessions are stored newest first, but don't rely on it). */
export function todaySession(sessions: SessionRecord[], today = dateKey(new Date())) {
  return sessions
    .filter((s) => s.date === today)
    .sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))[0];
}
