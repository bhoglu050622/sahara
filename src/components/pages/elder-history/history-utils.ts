import { APP_TIMEZONE, formatDayLabel, shiftDateKey } from "@/lib/dates";
import type { UiLocale } from "@/lib/i18n";
import { dayStatus, type SessionForStats } from "@/lib/stats";
import type { SessionRecord } from "@/lib/types";
import { weekdayInKolkata } from "@/v3/core/demo-timeline";

export const INITIAL_HISTORY_COUNT = 8;
export const HISTORY_PAGE_SIZE = 7;

export function sessionMinutes(startedAt: string, endedAt: string): number {
  const ms = new Date(endedAt).getTime() - new Date(startedAt).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.max(1, Math.round(ms / 60_000));
}

export function mondayOfWeekContaining(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const toMonday = wd === 0 ? -6 : 1 - wd;
  return shiftDateKey(key, toMonday);
}

export type CalendarWeekDay = {
  date: string;
  weekday: ReturnType<typeof weekdayInKolkata>;
  status: ReturnType<typeof dayStatus>;
  isToday: boolean;
  isRest: boolean;
};

const REST_WEEKDAYS = new Set(["Thu"]);

export function calendarWeekStrip(
  sessions: SessionForStats[],
  today: string,
): CalendarWeekDay[] {
  const monday = mondayOfWeekContaining(today);
  const days: CalendarWeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const date = shiftDateKey(monday, i);
    const onDay = sessions.filter((s) => s.date === date);
    const status = dayStatus(onDay);
    const weekday = weekdayInKolkata(date);
    const skippedRest = onDay.some(
      (s) => s.status === "skipped" && ("routine" in s ? s.routine === "gentle" : false),
    );
    const isRest =
      skippedRest || (REST_WEEKDAYS.has(weekday) && !onDay.some((s) => s.status === "completed"));
    days.push({
      date,
      weekday,
      status,
      isToday: date === today,
      isRest,
    });
  }
  return days;
}

export function monthGroupKey(date: string, locale: UiLocale): string {
  const [y, m] = date.split("-").map(Number);
  const intl = locale === "en-IN" || locale === "hi-Latn" ? "en-IN" : "hi-IN";
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(intl, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function groupSessionsByMonth(
  sessions: SessionRecord[],
  locale: UiLocale,
): { month: string; items: SessionRecord[] }[] {
  const groups = new Map<string, SessionRecord[]>();
  for (const s of sessions) {
    const month = monthGroupKey(s.date, locale);
    const list = groups.get(month) ?? [];
    list.push(s);
    groups.set(month, list);
  }
  return [...groups.entries()].map(([month, items]) => ({ month, items }));
}

export function hasSafetyPauseResume(
  session: SessionForStats & { keypadUsed?: boolean },
): boolean {
  if (session.status !== "completed") return false;
  if (session.keypadUsed) {
    const keypadNine = (session.transcript ?? []).some((line) => /keypad\s+9/i.test(line.text));
    if (keypadNine) return true;
  }
  return (session.transcript ?? []).some(
    (line) =>
      line.speaker === "system" &&
      (line.text.includes("pause") || line.text.includes("call.paused")),
  );
}

export function formatHistoryDayHeading(date: string, locale: UiLocale): string {
  const [y, m, d] = date.split("-").map(Number);
  const intl = locale === "en-IN" || locale === "hi-Latn" ? "en-IN" : "hi-IN";
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(intl, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

export function formatCallClock(iso: string, locale: UiLocale): string {
  const d = new Date(iso);
  const intl = locale === "en-IN" || locale === "hi-Latn" ? "en-IN" : "hi-IN";
  return d.toLocaleTimeString(intl, {
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
    timeZone: APP_TIMEZONE,
  });
}

export function weekdayPauseLabel(date: string, locale: UiLocale): string {
  const day = formatDayLabel(date, locale);
  return locale === "en-IN" || locale === "hi-Latn"
    ? `${day} — pressed 9, Sahara paused, then continued`
    : `${day.split(",")[0] ?? day} — 9 दबाया, सहारा रुक गई, फिर आगे बढ़े`;
}