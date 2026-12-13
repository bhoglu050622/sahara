"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { animate, stagger, useAnimate, useReducedMotion } from "motion/react";
import { DataScreenShell } from "@/components/data-screen-shell";
import { useI18n } from "@/components/i18n-provider";
import { SessionHistoryCard } from "@/components/pages/elder-history/session-history-card";
import { WeekStreakCard } from "@/components/pages/elder-history/week-streak-card";
import {
  calendarWeekStrip,
  groupSessionsByMonth,
  HISTORY_PAGE_SIZE,
  INITIAL_HISTORY_COUNT,
} from "@/components/pages/elder-history/history-utils";
import { PressSpring, Reveal } from "@/components/ui/motion-primitives";
import { useAppState } from "@/lib/client/use-app-state";
import { useForcedDataState } from "@/lib/client/use-forced-data-state";
import { dateKey } from "@/lib/dates";
import { resolveDataScreenPhase } from "@/lib/data-screen-state";
import { completedStreakDays } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

const ease = [0.22, 1, 0.36, 1] as const;

export function ElderHistoryList() {
  const forced = useForcedDataState();
  const { data, loading, error, refresh } = useAppState();
  const { locale, pick, t } = useI18n();
  const [openId, setOpenId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_HISTORY_COUNT);
  const [freshIds, setFreshIds] = useState<Set<string>>(() => new Set());
  const loadMoreRef = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const [loadScope, loadPlay] = useAnimate<HTMLDivElement>();

  const sortedSessions = useMemo(() => {
    const list = data?.sessions ?? [];
    return [...list].sort(
      (a, b) => b.date.localeCompare(a.date) || b.startedAt.localeCompare(a.startedAt),
    );
  }, [data?.sessions]);

  const visibleSessions = useMemo(
    () => sortedSessions.slice(0, visibleCount),
    [sortedSessions, visibleCount],
  );

  const phase = resolveDataScreenPhase(forced, {
    loading,
    error: error ?? (!loading && !data ? "missing" : null),
    isEmpty: sortedSessions.length === 0 && !loading,
  });

  const today = dateKey();
  const streak = data ? completedStreakDays(sortedSessions, today) : 0;
  const week = useMemo(
    () => (data ? calendarWeekStrip(sortedSessions, today) : []),
    [data, sortedSessions, today],
  );
  const grouped = useMemo(
    () => groupSessionsByMonth(visibleSessions, locale),
    [visibleSessions, locale],
  );

  const canLoadMore = visibleCount < sortedSessions.length;

  const loadMore = useCallback(() => {
    const prev = visibleCount;
    const next = Math.min(prev + HISTORY_PAGE_SIZE, sortedSessions.length);
    const added = sortedSessions.slice(prev, next).map((s) => s.id);
    setFreshIds(new Set(added));
    setVisibleCount(next);
    queueMicrotask(() => loadMoreRef.current?.focus());
  }, [sortedSessions, visibleCount]);

  useEffect(() => {
    if (reduced || freshIds.size === 0) return;
    const root = loadScope.current;
    if (!root) return;
    const nodes = root.querySelectorAll('[data-fresh-row="true"]');
    if (!nodes.length) return;
    const animation = loadPlay(
      nodes,
      { opacity: [0, 1], transform: ["translateY(12px)", "none"] },
      { duration: 0.36, delay: stagger(0.08), ease },
    );
    const done = () => setFreshIds(new Set());
    void animation.then(done);
    return () => animation.complete();
  }, [freshIds, loadPlay, loadScope, reduced, visibleCount]);

  if (phase !== "ready" || !data) {
    return (
      <DataScreenShell
        phase={phase === "ready" ? "loading" : phase}
        variant="history"
        onRetry={() => void refresh()}
        emptyAction={
          <Link
            href="/elder/session?start=1"
            className={cn(buttonVariants(), "min-h-14 px-4 text-elder")}
          >
            {t("elder.exerciseNow")}
          </Link>
        }
      >
        {null}
      </DataScreenShell>
    );
  }

  const callLocale = data.elder?.callLocale ?? "hi";
  const salutation = data.elder?.salutation ?? "";

  return (
    <DataScreenShell phase="ready" variant="history" onRetry={() => void refresh()}>
      <div className="mx-auto min-w-0 max-w-[560px] space-y-6 pb-8">
        <header>
          <h1 className="font-display text-[clamp(1.75rem,5vw,2.5rem)] font-semibold leading-tight text-ink">
            {t("history.title")}
          </h1>
          <p className="mt-2 text-elder text-ink-2">
            {pick(
              "Past mornings with Sahara — tap a day to read the full conversation.",
              "सहारा के साथ पिछली सुबहें — पूरी बातचीत के लिए दिन पर टैप करें।",
            )}
          </p>
        </header>

        <WeekStreakCard streak={streak} week={week} />

        <Reveal>
          <div ref={loadScope} className="space-y-8">
            {grouped.map((group) => (
              <section
                key={group.month}
                aria-labelledby={`month-${group.month}`}
                className="space-y-4"
              >
                <h2
                  id={`month-${group.month}`}
                  className="text-elder font-semibold uppercase tracking-wide text-ink-3"
                >
                  {group.month}
                </h2>
                <div className="space-y-4">
                  {group.items.map((session) => (
                    <div
                      key={session.id}
                      data-fresh-row={freshIds.has(session.id) ? "true" : undefined}
                    >
                      <SessionHistoryCard
                        session={session}
                        expanded={openId === session.id}
                        onToggle={() =>
                          setOpenId((id) => (id === session.id ? null : session.id))
                        }
                        elderSalutation={salutation}
                        callLocale={callLocale}
                      />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </Reveal>

        {canLoadMore ? (
          <PressSpring
            ref={loadMoreRef}
            type="button"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "min-h-14 w-full border-rule bg-sheet text-elder font-semibold text-terracotta-dark shadow-warm hover:bg-paper-2",
            )}
            onClick={loadMore}
          >
            {pick("See older mornings", "और पुराने देखें")}
          </PressSpring>
        ) : sortedSessions.length > INITIAL_HISTORY_COUNT ? (
          <p className="text-center text-elder text-ink-3" role="status">
            {pick("You reached the oldest saved morning.", "सबसे पुरानी सुबह दिखा दी गई।")}
          </p>
        ) : null}
      </div>
    </DataScreenShell>
  );
}