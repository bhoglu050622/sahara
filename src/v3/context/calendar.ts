import type { ContextSnapshot, Tri } from "@/v3/contracts";
import calendarRaw from "@/v3/context/calendar-2026-27.json";

export type CalendarEntry = {
  date: string;
  key: string;
  kind: "festival" | "fast";
  name: Tri;
  source: string;
  verify?: boolean;
};

const ENTRIES = calendarRaw as CalendarEntry[];

export function calendarForLivePlan(): CalendarEntry[] {
  return ENTRIES.filter((e) => !e.verify);
}

export function calendarDay(date: string): ContextSnapshot["day"] | undefined {
  const hit = calendarForLivePlan().find((e) => e.date === date);
  if (!hit) return undefined;
  return { key: hit.key, kind: hit.kind, name: hit.name, source: hit.source };
}

export function allCalendarEntries(): CalendarEntry[] {
  return ENTRIES;
}