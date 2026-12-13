import { elderSpokenAlt } from "@/lib/elder-spoken";
import { dateKey, shiftDateKey } from "@/lib/dates";
import { STATUS_PRIORITY } from "@/lib/labels";
import { PAIN_LABEL } from "@/lib/summary";
import type { Alert, PainLevel, RedFlag, SessionRecord, SessionStatus, TranscriptLine } from "@/lib/types";

export const THREE_BY_THREE_TARGET = 3;

export type ThreeByThreeResult = { safeDays: number; target: number; met: boolean };

/** Fields components need; full `SessionRecord` is assignable. */
export type SessionForStats = Pick<
  SessionRecord,
  | "id"
  | "date"
  | "status"
  | "redFlag"
  | "painBefore"
  | "painAfter"
  | "exercisesDone"
  | "exercisesTotal"
  | "transcript"
  | "startedAt"
>;

export type WeekStripDay = {
  date: string;
  isToday: boolean;
  status: SessionStatus | null;
  isSafeNorthStar: boolean;
  isCompleted: boolean;
};

/** One cell on the family calendar (last 14 days + today). */
export type CalendarWindowDay = {
  date: string;
  isToday: boolean;
  status: SessionStatus | null;
};

export const CALENDAR_WINDOW_DAYS = 15;

export type StatsFingerprint = {
  weekDone: number;
  safeStreak: number;
  completedStreak: number;
  threeByThree: ThreeByThreeResult;
  lastPain: PainLevel | null;
  stopsIn7: number;
  missedIn7: number;
  strip: Pick<WeekStripDay, "date" | "status" | "isSafeNorthStar" | "isCompleted">[];
};

/** Tier 1 red-flag on a session disqualifies it from the north-star 3×3 count. */
export function isTier1RedFlag(flag: RedFlag | null | undefined): boolean {
  if (!flag) return false;
  if (flag.tier === 2) return false;
  return flag.tier === 1 || flag.tier === undefined;
}

export function isSafeSession(session: SessionForStats): boolean {
  return session.status === "completed" && !isTier1RedFlag(session.redFlag);
}

/** Safe exercise mornings in the last 7 calendar days (IST keys), north-star target 3. */
export function threeByThree(sessions: SessionForStats[], today = dateKey()): ThreeByThreeResult {
  const safeDates = new Set<string>();
  for (let i = 0; i < 7; i++) {
    const d = shiftDateKey(today, -i);
    if (sessions.some((s) => s.date === d && isSafeSession(s))) safeDates.add(d);
  }
  const safeDays = safeDates.size;
  const target = THREE_BY_THREE_TARGET;
  return { safeDays, target, met: safeDays >= target };
}

export function formatThreeByThree(result: ThreeByThreeResult, englishUi: boolean): string {
  if (result.met) return `${result.target}/${result.target}`;
  return englishUi ? `${result.safeDays} of ${result.target}` : `${result.safeDays} में से ${result.target}`;
}

const WEEK_MORNING_DAYS = 7;

/** Family header: completed mornings in the rolling 7-day window (matches calendar strip). */
export function formatWeekMornings(done: number, englishUi: boolean): string {
  if (englishUi) return `${done} of ${WEEK_MORNING_DAYS}`;
  return `${done}/${WEEK_MORNING_DAYS}`;
}

/** When a day has several calls, the calendar shows the most important outcome. */
export function dominantDayStatus(sessionsOnDay: SessionForStats[]): SessionStatus | null {
  for (const s of STATUS_PRIORITY) if (sessionsOnDay.some((x) => x.status === s)) return s;
  return null;
}

/** Alias used by calendar and history. */
export function dayStatus(sessionsOnDay: SessionForStats[]): SessionStatus | null {
  return dominantDayStatus(sessionsOnDay);
}

function sessionsOnDate(sessions: SessionForStats[], date: string): SessionForStats[] {
  return sessions.filter((s) => s.date === date);
}

/** Last 14 calendar days plus today — family dashboard calendar (no future days). */
export function rollingCalendarWindow(sessions: SessionForStats[], today = dateKey()): CalendarWindowDay[] {
  const days: CalendarWindowDay[] = [];
  for (let i = CALENDAR_WINDOW_DAYS - 1; i >= 0; i--) {
    const date = shiftDateKey(today, -i);
    const onDay = sessionsOnDate(sessions, date);
    days.push({
      date,
      isToday: date === today,
      status: dominantDayStatus(onDay),
    });
  }
  return days;
}

/** Legend entries for the calendar — only outcomes that appear in the window. */
export function calendarLegendStatuses(days: CalendarWindowDay[]): SessionStatus[] {
  const seen = new Set<SessionStatus>();
  for (const d of days) if (d.status) seen.add(d.status);
  return STATUS_PRIORITY.filter((s) => seen.has(s));
}

/** Last 7 calendar days ending today — single source for elder week strip and dashboards. */
export function rollingWeekStrip(sessions: SessionForStats[], today = dateKey()): WeekStripDay[] {
  const days: WeekStripDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = shiftDateKey(today, -i);
    const onDay = sessionsOnDate(sessions, date);
    const status = dominantDayStatus(onDay);
    days.push({
      date,
      isToday: date === today,
      status,
      isSafeNorthStar: onDay.some(isSafeSession),
      isCompleted: onDay.some((s) => s.status === "completed"),
    });
  }
  return days;
}

/** Consecutive safe mornings ending today, or yesterday if today is not safe yet. */
export function safeStreakDays(sessions: SessionForStats[], today = dateKey()): number {
  const safeDates = new Set(sessions.filter(isSafeSession).map((s) => s.date));
  let streak = 0;
  let cursor = safeDates.has(today) ? today : shiftDateKey(today, -1);
  while (safeDates.has(cursor)) {
    streak++;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

/** Consecutive completed sessions (any outcome except incomplete). Used for “days in a row” chip. */
export function completedStreakDays(sessions: SessionForStats[], today = dateKey()): number {
  const completed = new Set(sessions.filter((s) => s.status === "completed").map((s) => s.date));
  let streak = 0;
  let cursor = completed.has(today) ? today : shiftDateKey(today, -1);
  while (completed.has(cursor)) {
    streak++;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

function lastPainAfter(sessions: SessionForStats[]): PainLevel | null {
  const sorted = [...sessions].sort(
    (a, b) => b.date.localeCompare(a.date) || (b.startedAt ?? "").localeCompare(a.startedAt ?? ""),
  );
  for (const s of sorted) {
    if (s.status === "completed" && s.painAfter) return s.painAfter;
  }
  return null;
}

export function lastPainPair(sessions: SessionForStats[]): { before: PainLevel; after: PainLevel } | null {
  const sorted = [...sessions].sort(
    (a, b) => b.date.localeCompare(a.date) || (b.startedAt ?? "").localeCompare(a.startedAt ?? ""),
  );
  for (const s of sorted) {
    if (s.status === "completed" && s.painBefore && s.painAfter) {
      return { before: s.painBefore, after: s.painAfter };
    }
  }
  return null;
}

export function countStopsInRolling7(sessions: SessionForStats[], today = dateKey()): number {
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = shiftDateKey(today, -i);
    if (sessionsOnDate(sessions, d).some((s) => s.status === "stopped")) n++;
  }
  return n;
}

export function countMissedInRolling7(sessions: SessionForStats[], today = dateKey()): number {
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = shiftDateKey(today, -i);
    if (sessionsOnDate(sessions, d).some((s) => s.status === "no_response")) n++;
  }
  return n;
}

const TRIVIAL_ELDER_QUOTE = /^(haan ji|haan|ji|ha|nahi|hmm|theek|ok)$/i;

/** One elder quote for history card — distinctive pain/stop line in call locale script. */
export function sessionHistoryQuote(
  session: SessionForStats,
  opts?: { callLocale?: string; latin?: boolean },
): string {
  const latinUi = opts?.latin ?? false;
  const callLocale = opts?.callLocale ?? "hi";

  const display = (latin: string, alt?: string) => {
    if (latinUi) return latin;
    if (alt && alt !== latin) return alt;
    return elderSpokenAlt(callLocale, latin) ?? latin;
  };

  if (session.redFlag?.quote) return display(session.redFlag.quote);

  const lines = session.transcript ?? [];
  const candidates: { text: string; score: number }[] = [];
  for (const line of lines) {
    if (line.speaker !== "elder" || !line.text || line.text.startsWith("[") || line.text === "call.noResponse") continue;
    const raw = line.text.trim();
    if (TRIVIAL_ELDER_QUOTE.test(raw)) continue;
    const shown = display(raw, line.alt);
    let score = raw.length;
    if (/chakkar|seene|dard|ghutna|akda|lag raha/i.test(raw)) score += 20;
    if (/^(kam|thoda|bahut)$/i.test(raw)) score += 8;
    candidates.push({ text: shown, score });
  }
  candidates.sort((a, b) => b.score - a.score);
  if (candidates[0]) return candidates[0].text;

  for (const line of lines) {
    if (line.speaker === "elder" && line.text && !line.text.startsWith("[")) {
      return display(line.text, line.alt);
    }
  }
  return "";
}

function localizeKeypadTranscriptLine(text: string, t: (key: string) => string): string {
  const m = text.match(/^Keypad\s+(\S)$/i);
  if (!m) return text;
  return `${t("call.keypad")} ${m[1]}`;
}

export function resolveTranscriptLineText(
  line: TranscriptLine,
  opts: { latin: boolean; callLocale?: string; t: (key: string) => string },
): string {
  if (line.speaker === "system" && line.text.startsWith("call.")) return opts.t(line.text);
  const keypadLocalized = localizeKeypadTranscriptLine(line.text, opts.t);
  if (line.speaker === "sahara") {
    if (opts.latin) return keypadLocalized;
    return line.alt && line.alt !== line.text ? line.alt : keypadLocalized;
  }
  if (opts.latin) return keypadLocalized;
  if (line.alt && line.alt !== line.text) return line.alt;
  return elderSpokenAlt(opts.callLocale ?? "hi", keypadLocalized) ?? keypadLocalized;
}

export function computeStats(sessions: SessionForStats[], alerts: Alert[], today = dateKey()) {
  const northStar = threeByThree(sessions, today);
  const safeStreak = safeStreakDays(sessions, today);
  const lastPain = lastPainAfter(sessions);
  const strip = rollingWeekStrip(sessions, today);
  const weekDone = strip.filter((d) => d.isCompleted).length;
  const streak = completedStreakDays(sessions, today);
  const withPain = sessions
    .filter((s) => s.status === "completed" && s.painBefore && s.painAfter)
    .slice(0, 7);
  const avgDrop = withPain.length
    ? withPain.reduce((sum, s) => sum + PAIN_LABEL[s.painBefore!].score - PAIN_LABEL[s.painAfter!].score, 0) / withPain.length
    : null;
  const openAlerts = alerts.filter((a) => !a.acknowledged).length;
  const stopsIn7 = countStopsInRolling7(sessions, today);
  const missedIn7 = countMissedInRolling7(sessions, today);

  return {
    weekDone,
    streak,
    avgDrop,
    openAlerts,
    threeByThree: northStar,
    safeStreak,
    lastPain,
    stopsIn7,
    missedIn7,
    strip,
  };
}

export function statsFingerprint(sessions: SessionForStats[], alerts: Alert[], today = dateKey()): StatsFingerprint {
  const s = computeStats(sessions, alerts, today);
  return {
    weekDone: s.weekDone,
    safeStreak: s.safeStreak,
    completedStreak: s.streak,
    threeByThree: s.threeByThree,
    lastPain: s.lastPain,
    stopsIn7: s.stopsIn7,
    missedIn7: s.missedIn7,
    strip: s.strip.map(({ date, status, isSafeNorthStar, isCompleted }) => ({
      date,
      status,
      isSafeNorthStar,
      isCompleted,
    })),
  };
}