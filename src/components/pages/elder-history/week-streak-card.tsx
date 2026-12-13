"use client";

import { Check } from "lucide-react";
import { CountUp, Reveal } from "@/components/ui/motion-primitives";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";
import type { CalendarWeekDay } from "@/components/pages/elder-history/history-utils";

const WEEKDAY_SHORT: Record<CalendarWeekDay["weekday"], { en: string; hi: string }> = {
  Mon: { en: "Mon", hi: "सो" },
  Tue: { en: "Tue", hi: "मं" },
  Wed: { en: "Wed", hi: "बु" },
  Thu: { en: "Thu", hi: "गु" },
  Fri: { en: "Fri", hi: "शु" },
  Sat: { en: "Sat", hi: "श" },
  Sun: { en: "Sun", hi: "र" },
};

export function WeekStreakCard({
  streak,
  week,
}: {
  streak: number;
  week: CalendarWeekDay[];
}) {
  const { pick, locale } = useI18n();
  const english = locale === "en-IN" || locale === "hi-Latn";

  return (
    <Reveal>
      <section
        aria-labelledby="history-streak-heading"
        className="rounded-card border border-rule bg-sheet p-5 shadow-warm"
      >
        <h2 id="history-streak-heading" className="sr-only">
          {pick("Morning streak", "लगातार सुबह")}
        </h2>
        <p className="font-display text-[clamp(1.75rem,5vw,2.25rem)] font-semibold leading-tight text-ink">
          {english ? (
            <>
              <CountUp value={streak} className="tabular-nums" /> mornings in a row
            </>
          ) : (
            <>
              लगातार <CountUp value={streak} className="tabular-nums" /> सुबह
            </>
          )}
        </p>
        <p className="mt-2 text-elder text-ink-2">
          {pick(
            "Each tick is a completed morning this week. Thursday is a gentle rest day.",
            "हर निशान इस हफ़्ते की पूरी सुबह। गुरुवार हल्का आराम का दिन।",
          )}
        </p>

        <ul
          className="mt-6 grid grid-cols-7 gap-2"
          aria-label={pick("This week", "इस हफ़्ते")}
        >
          {week.map((day) => {
            const label = WEEKDAY_SHORT[day.weekday];
            const done = day.status === "completed" && !day.isRest;
            const stopped = day.status === "stopped";
            const aria = english
              ? `${label.en}: ${day.isRest ? "rest" : done ? "completed" : stopped ? "paused" : "no session"}`
              : `${label.hi}: ${day.isRest ? "आराम" : done ? "पूरी" : stopped ? "रुका" : "कोई सत्र नहीं"}`;

            return (
              <li key={day.date} className="flex min-w-0 flex-col items-center gap-2 text-center">
                <span className="text-caption font-semibold text-ink-3" aria-hidden>
                  {english ? label.en : label.hi}
                </span>
                <span
                  className={cn(
                    "flex size-11 items-center justify-center rounded-full border-2 transition-colors",
                    day.isToday && "ring-2 ring-terracotta ring-offset-2 ring-offset-sheet",
                    day.isRest && "border-dashed border-rule bg-paper-2",
                    !day.isRest && done && "border-neem-700 bg-neem text-white",
                    !day.isRest && stopped && "border-laal bg-laal-50",
                    !day.isRest && !done && !stopped && "border-rule bg-paper",
                  )}
                  role="img"
                  aria-label={aria}
                >
                  {done ? <Check className="size-5" strokeWidth={2.5} aria-hidden /> : null}
                  {stopped ? (
                    <span className="font-mono text-sm font-bold text-laal-dark" aria-hidden>
                      9
                    </span>
                  ) : null}
                  {day.isRest ? (
                    <span className="text-caption font-medium text-ink-3" aria-hidden>
                      {english ? "Rest" : "आराम"}
                    </span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </Reveal>
  );
}