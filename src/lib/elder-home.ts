import { dateKey } from "@/lib/dates";
import { completedStreakDays, safeStreakDays } from "@/lib/stats";
import type { SessionRecord, WhatsAppMessage } from "@/lib/types";

/** @deprecated Prefer `safeStreakDays` / `completedStreakDays` from `@/lib/stats`. */
export function streakDays(sessions: SessionRecord[], today = dateKey(new Date())): number {
  return completedStreakDays(sessions, today);
}

export { safeStreakDays, completedStreakDays };

/** Today's most recent session (sessions are stored newest first, but don't rely on it). */
export function todaySession(sessions: SessionRecord[], today = dateKey(new Date())) {
  return sessions
    .filter((s) => s.date === today)
    .sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))[0];
}

/** The family's latest WhatsApp reply from the last day, shown on the elder's home screen. */
export function latestFamilyReply(messages: WhatsAppMessage[], now: number = Date.now()): WhatsAppMessage | undefined {
  return messages
    .filter((m) => m.direction === "inbound" && now - new Date(m.createdAt).getTime() < 24 * 60 * 60 * 1000)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}
