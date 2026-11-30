"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dateKey } from "@/lib/dates";
import { STATUS_META, STATUS_PRIORITY } from "@/lib/labels";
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

function dayStatus(sessions: SessionRecord[]): SessionStatus | null {
  for (const s of STATUS_PRIORITY) if (sessions.some((x) => x.status === s)) return s;
  return null;
}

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
  const [cursor, setCursor] = useState(() => {
    const [y, m] = today.split("-").map(Number);
    return { y, m };
  });

  const byDate = new Map<string, SessionRecord[]>();
  for (const s of sessions) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);

  const first = new Date(Date.UTC(cursor.y, cursor.m - 1, 1));
  const daysInMonth = new Date(Date.UTC(cursor.y, cursor.m, 0)).getUTCDate();
  const leading = (first.getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${cursor.y}-${String(cursor.m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`),
  ];
  while (cells.length % 7) cells.push(null);

  const monthLabel = first.toLocaleDateString(locale === "en" ? "en-IN" : "hi-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  const shift = (delta: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(Date.UTC(y, m - 1 + delta, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 };
    });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Button variant="ghost" size="icon-lg" onClick={() => shift(-1)} aria-label={pick("Previous month", "पिछला महीना")}>
          <ChevronLeft aria-hidden />
        </Button>
        <p className="text-lg font-semibold">{monthLabel}</p>
        <Button variant="ghost" size="icon-lg" onClick={() => shift(1)} aria-label={pick("Next month", "अगला महीना")}>
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {WEEKDAYS.map(([en, hi]) => (
          <div key={en} className="pb-1">
            <span className="block">{locale === "en" ? en : hi}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((date, i) => {
          if (!date) return <div key={`e${i}`} />;
          const list = byDate.get(date) ?? [];
          const status = dayStatus(list);
          const meta = status ? STATUS_META[status] : null;
          const isToday = date === today;
          const isFuture = date > today;
          return (
            <button
              key={date}
              type="button"
              disabled={!list.length}
              onClick={() => onSelect(date)}
              aria-label={`${date}: ${meta ? (locale === "en" ? meta.en : meta.hi) : isFuture ? pick("upcoming", "आने वाला") : pick("no call", "कॉल नहीं")}`}
              aria-pressed={selectedDate === date}
              className={cn(
                "relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm tabular-nums ring-1 transition-colors",
                meta ? "bg-card text-foreground ring-[#2A2118]/10" : "bg-transparent text-muted-foreground ring-transparent",
                isFuture && "opacity-50",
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
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {(Object.keys(STATUS_META) as SessionStatus[]).map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", STATUS_META[s].dot)} aria-hidden />
            {locale === "en" ? STATUS_META[s].en : STATUS_META[s].hi}
          </li>
        ))}
      </ul>
    </div>
  );
}
