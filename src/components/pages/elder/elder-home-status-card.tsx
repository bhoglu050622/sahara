"use client";

import { Loader2 } from "lucide-react";
import { Reveal } from "@/components/ui/motion-primitives";
import { formatDailyCallTime } from "@/lib/i18n/persona-display";
import { painLabelFor } from "@/lib/summary";
import type { UiLocale } from "@/lib/i18n/types";
import type { SessionRecord } from "@/lib/types";
import { NeemCheckMark } from "@/components/pages/elder/neem-check-mark";
import { cn } from "@/lib/utils";

type PickFn = (en: string, hi: string) => string;

type Props = {
  pick: PickFn;
  locale: UiLocale;
  callTime: string;
  today: SessionRecord | undefined;
  stoppedToday: boolean;
  doneToday: boolean;
  exercisesTotalFallback: number;
};

export function ElderHomeStatusCard({
  pick,
  locale,
  callTime,
  today,
  stoppedToday,
  doneToday,
  exercisesTotalFallback,
}: Props) {
  const total = today?.exercisesTotal ?? exercisesTotalFallback;
  const done = today?.exercisesDone ?? 0;

  let headline = pick("Today's exercises · Still to go", "आज की कसरत · अभी बाकी");
  if (stoppedToday) {
    headline = pick("Today's exercises · Paused for safety", "आज की कसरत · सुरक्षा के लिए रुकी");
  } else if (doneToday) {
    headline = pick(`Today's exercises · Done · ${done}/${total}`, `आज की कसरत · हो गई · ${done}/${total}`);
  } else if (today && !doneToday && !stoppedToday) {
    headline = pick(`Today's exercises · In progress · ${done}/${total}`, `आज की कसरत · चल रही है · ${done}/${total}`);
  }

  return (
    <Reveal>
      <section
        aria-labelledby="elder-today-status"
        className={cn(
          "overflow-hidden rounded-card border border-rule bg-sheet shadow-[0_1px_0_rgb(28_24_19/0.04),0_18px_40px_-18px_rgb(92_52_20/0.18)]",
          stoppedToday && "border-laal/35 bg-laal-50/40",
          doneToday && "ring-1 ring-neem/15",
        )}
      >
        <div className="flex min-w-0 gap-4 p-5 sm:p-6">
          <div className="flex shrink-0 items-start pt-0.5">
            {doneToday ? (
              <NeemCheckMark
                className="size-14 shrink-0 sm:size-16"
                label={pick("Today's exercises completed", "आज की कसरत पूरी हो गई")}
              />
            ) : stoppedToday ? (
              <span
                className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-laal/40 bg-sheet text-elder font-bold text-laal-dark sm:size-16"
                aria-hidden
              >
                —
              </span>
            ) : (
              <span
                className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-rule bg-paper-2 text-caption font-mono font-semibold tabular-nums text-ink-2 sm:size-16"
                aria-hidden
              >
                {done}/{total}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-caption font-medium text-ink-3">
              {formatDailyCallTime(locale, callTime)}
            </p>
            <h2
              id="elder-today-status"
              className="font-display text-[clamp(1.375rem,4.5vw,1.75rem)] font-semibold leading-snug tracking-tight text-ink"
              lang="hi"
            >
              {headline}
            </h2>
            {doneToday && today?.painBefore && today.painAfter && (
              <p className="font-devanagari text-elder leading-relaxed text-ink-2" lang="hi">
                <span className="text-ink-3">{pick("Pain", "दर्द")}: </span>
                {painLabelFor(today.painBefore, locale)} → {painLabelFor(today.painAfter, locale)}
              </p>
            )}
            {stoppedToday && (
              <p className="text-elder leading-relaxed text-ink-2">
                {pick(
                  "Rest today, Papa ji. Call 112 if you feel worse.",
                  "आज आराम कीजिए, पापा जी। तकलीफ़ बढ़े तो 112 पर कॉल करें।",
                )}
              </p>
            )}
            {!today && (
              <p className="text-elder text-ink-2">
                {pick("Your morning call guides four gentle moves.", "सुबह की कॉल पर चार हल्की कसरतें होती हैं।")}
              </p>
            )}
          </div>
        </div>
      </section>
    </Reveal>
  );
}

export function ElderHomeLoadingCard() {
  return (
    <div
      className="grid min-h-[40vh] place-items-center rounded-card border border-rule bg-sheet p-8 shadow-[0_1px_0_rgb(28_24_19/0.04)]"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="size-10 animate-spin text-terracotta" aria-hidden />
      <span className="sr-only">Loading</span>
    </div>
  );
}