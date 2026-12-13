"use client";
import { isLatinMarketingUi } from "@/lib/i18n";

import { useMemo } from "react";
import { dateKey, formatDayLabel } from "@/lib/dates";
import { STATUS_META } from "@/lib/labels";
import { calendarLegendStatuses, rollingCalendarWindow } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";
import type { SessionRecord, SessionStatus } from "@/lib/types";

const WEEKDAYS = [
  ["Mon", "सोम"],
  ["Tue", "मंगल"],
  ["Wed", "बुध"],
  ["Thu", "गुरु"],
  ["Fri", "शुक्र"],
  ["Sat", "शनि"],
  ["Sun", "रवि"],
];

export function SessionCalendar({
  sessions,
  selectedDate,
  onSelect,
}: {
  sessions: SessionRecord[];
  selectedDate: string | null;
  onSelect: (date: string) => void;
}) {
  const today = dateKey();
  const { locale, pick } = useI18n();

  const byDate = useMemo(() => {
    const map = new Map<string, SessionRecord[]>();
    for (const s of sessions) map.set(s.date, [...(map.get(s.date) ?? []), s]);
    return map;
  }, [sessions]);

  const windowDays = useMemo(() => rollingCalendarWindow(sessions, today), [sessions, today]);
  const legend = useMemo(() => calendarLegendStatuses(windowDays), [windowDays]);

  const leading = useMemo(() => {
    const first = windowDays[0]?.date;
    if (!first) return 0;
    const d = new Date(`${first}T12:00:00+05:30`);
    return (d.getDay() + 6) % 7;
  }, [windowDays]);

  const cells: ({ date: string } | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...windowDays.map((d) => ({ date: d.date })),
  ];
  while (cells.length % 7) cells.push(null);

  const rangeLabel = `${formatDayLabel(windowDays[0]!.date, locale)} – ${formatDayLabel(today, locale)}`;

  return (
    <div>
      <p className="mb-3 text-center text-lg font-semibold">{rangeLabel}</p>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {WEEKDAYS.map(([en, hi]) => (
          <div key={en} className="pb-1">
            <span className="block">{isLatinMarketingUi(locale) ? en : hi}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, i) => {
          if (!cell) return <div key={`e${i}`} aria-hidden />;
          const { date } = cell;
          const list = byDate.get(date) ?? [];
          const status = windowDays.find((d) => d.date === date)?.status ?? null;
          const meta = status ? STATUS_META[status] : null;
          const isToday = date === today;
          return (
            <button
              key={date}
              type="button"
              disabled={!list.length}
              onClick={() => onSelect(date)}
              aria-label={`${formatDayLabel(date, locale)}: ${
                meta ? (isLatinMarketingUi(locale) ? meta.en : meta.hi) : pick("no call", "कॉल नहीं")
              }`}
              aria-pressed={selectedDate === date}
              className={cn(
                "relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm tabular-nums ring-1 transition-colors",
                meta ? "bg-card text-foreground ring-[#2A2118]/10" : "bg-transparent text-muted-foreground ring-transparent",
                isToday && "outline-2 outline-offset-1 outline-primary",
                selectedDate === date && "ring-2 ring-[#0D7C66]",
                list.length ? "hover:bg-[#F3EEE6]" : "cursor-default",
              )}
            >
              {Number(date.slice(8))}
              {meta && <span className={cn("mt-1 size-2 rounded-full", meta.dot)} aria-hidden />}
              {list.length > 1 && <span className="absolute top-0.5 right-1 text-xs text-muted-foreground">×{list.length}</span>}
            </button>
          );
        })}
      </div>
      {legend.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {legend.map((s: SessionStatus) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", STATUS_META[s].dot)} aria-hidden />
              {isLatinMarketingUi(locale) ? STATUS_META[s].en : STATUS_META[s].hi}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}