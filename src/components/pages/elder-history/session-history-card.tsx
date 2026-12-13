"use client";

import { ChevronDown } from "lucide-react";
import { useId } from "react";
import { Transcript } from "@/components/transcript";
import { PressSpring } from "@/components/ui/motion-primitives";
import { useI18n } from "@/components/i18n-provider";
import { displaySalutation } from "@/lib/i18n/persona-display";
import { isEnglishUi } from "@/lib/i18n";
import { STATUS_META } from "@/lib/labels";
import { painLabelFor } from "@/lib/summary";
import type { SessionRecord } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  formatCallClock,
  formatHistoryDayHeading,
  hasSafetyPauseResume,
  sessionMinutes,
  weekdayPauseLabel,
} from "@/components/pages/elder-history/history-utils";

export function SessionHistoryCard({
  session,
  expanded,
  onToggle,
  elderSalutation,
  callLocale,
}: {
  session: SessionRecord;
  expanded: boolean;
  onToggle: () => void;
  elderSalutation: string;
  callLocale: string;
}) {
  const panelId = useId();
  const { locale, pick, t } = useI18n();
  const meta = STATUS_META[session.status];
  const minutes = sessionMinutes(session.startedAt, session.endedAt);
  const english = isEnglishUi(locale) || locale === "hi-Latn";
  const pauseNote = hasSafetyPauseResume(session);

  const summaryLine =
    session.status === "completed"
      ? pick(
          `All ${session.exercisesTotal} exercises done · ${minutes} min`,
          `सभी ${session.exercisesTotal} कसरत पूरी · ${minutes} मिनट`,
        )
      : pick(
          `${session.exercisesDone}/${session.exercisesTotal} exercises · ${meta.en}`,
          `${session.exercisesDone}/${session.exercisesTotal} कसरत · ${meta.hi}`,
        );

  const painChip =
    session.painBefore && session.painAfter ? (
      <span className="inline-flex min-h-9 items-center rounded-pill border border-rule bg-paper px-3 text-elder text-ink-2">
        {pick("Pain", "दर्द")}: {painLabelFor(session.painBefore, locale)} →{" "}
        {painLabelFor(session.painAfter, locale)}
      </span>
    ) : null;

  return (
    <article
      className="overflow-hidden rounded-card border border-rule bg-sheet shadow-warm"
      data-testid="history-day-card"
    >
      <PressSpring
        type="button"
        className={cn(
          "flex w-full min-h-[72px] flex-col gap-3 px-4 py-4 text-left transition-colors",
          "hover:bg-paper-2 focus-visible:outline focus-visible:outline-[5px] focus-visible:outline-terracotta focus-visible:outline-offset-[-2px]",
          expanded && "border-b border-rule bg-paper-2",
        )}
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
        data-testid="history-expand"
      >
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="font-display text-title font-semibold leading-snug text-ink">
              {formatHistoryDayHeading(session.date, locale)}
            </p>
            <p className="font-mono text-elder tabular-nums text-ink-2">
              {formatCallClock(session.startedAt, locale)}
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-pill px-3 py-1 text-caption font-semibold ring-1",
              meta.chip,
            )}
          >
            {english ? meta.en : meta.hi}
          </span>
        </div>

        <p className="text-elder font-medium text-ink">{summaryLine}</p>

        <div className="flex flex-wrap gap-2">{painChip}</div>

        {pauseNote ? (
          <p className="rounded-tile border border-dhoop-100 bg-dhoop-100/60 px-3 py-2 text-elder text-ink-2">
            {weekdayPauseLabel(session.date, locale)}
          </p>
        ) : null}

        <span className="flex min-h-11 items-center justify-between gap-2 text-elder font-semibold text-terracotta-dark">
          <span>{expanded ? pick("Hide conversation", "बातचीत छुपाएँ") : t("history.expand")}</span>
          <ChevronDown
            className={cn("size-6 shrink-0 transition-transform duration-200", expanded && "rotate-180")}
            aria-hidden
          />
        </span>
      </PressSpring>

      {expanded ? (
        <div id={panelId} className="border-t border-rule bg-paper px-3 pb-4 pt-3">
          <Transcript
            lines={session.transcript}
            elderLabel={displaySalutation(locale, elderSalutation)}
            autoScroll={false}
            variant="ledger"
            className="max-h-[min(420px,55vh)] overflow-y-auto"
            latinToggle
            callLocale={callLocale}
          />
        </div>
      ) : null}
    </article>
  );
}