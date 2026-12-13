"use client";

import { useId, useMemo, useState } from "react";
import { Flame, Hand } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { CountUp, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { familySeed } from "@/lib/family/view-model";

type PainPoint = { day: string; before: string | null; after: string | null };

const PAIN_HEIGHT: Record<string, number> = {
  bahut: 95,
  thoda: 72,
  kam: 32,
};

function painHeight(level: string | null, rest: boolean): number {
  if (rest) return 55;
  if (!level) return 40;
  return PAIN_HEIGHT[level] ?? 60;
}

function PainTrendChart({ trend }: { trend: readonly PainPoint[] }) {
  const reduced = useReducedMotion();
  const chartId = useId();
  const [active, setActive] = useState<number | null>(null);

  const bars = useMemo(
    () =>
      trend.map((row, i) => {
        const rest = row.before == null && row.after == null;
        return {
          day: row.day,
          beforeH: painHeight(row.before, rest),
          afterH: rest ? painHeight(null, true) : painHeight(row.after, false),
          rest,
          beforeLabel: row.before ?? "Rest",
          afterLabel: row.after ?? "Rest",
        };
      }),
    [trend],
  );

  return (
    <StaggerItem className="rounded-card border border-rule bg-sheet p-5 shadow-[var(--shadow-warm)]">
      <div className="mb-3">
        <p className="text-caption font-bold uppercase tracking-wide text-ink-3">Pain trend</p>
        <p className="text-body text-ink-2">Before vs after · 7 days</p>
      </div>
      <motion.div
        className="mt-2 flex h-16 items-end justify-between gap-1"
        role="img"
        aria-labelledby={chartId}
      >
        <p id={chartId} className="sr-only">
          Seven day knee pain: before call versus after, lower bars mean less pain. Thursday was a rest day.
        </p>
        {bars.map((b, i) => {
          const open = active === i;
          return (
            <div
              key={b.day}
              className="relative flex min-w-0 flex-1 flex-col items-stretch"
              onMouseLeave={() => setActive(null)}
            >
              <button
                type="button"
                className="flex h-16 w-full min-w-0 cursor-pointer items-end gap-0.5 rounded-tile px-0.5 focus-visible:outline-none focus-visible:shadow-focus"
                aria-label={`${b.day}: before ${b.beforeLabel}, after ${b.afterLabel}`}
                aria-expanded={open}
                onFocus={() => setActive(i)}
                onBlur={() => setActive((v) => (v === i ? null : v))}
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive((v) => (v === i ? null : i))}
              >
                <motion.span
                  className={`min-w-0 flex-1 rounded-t-sm ${b.rest ? "bg-rule" : "bg-paper-2"}`}
                  initial={reduced ? false : { scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.04, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  style={{ height: `${b.beforeH}%`, transformOrigin: "bottom" }}
                />
                <motion.span
                  className={`min-w-0 flex-1 rounded-t-sm ${b.rest ? "bg-rule" : "bg-neem/80"}`}
                  initial={reduced ? false : { scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.04 + 0.05, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  style={{ height: `${b.afterH}%`, transformOrigin: "bottom" }}
                />
              </button>
              <span className="mt-1 truncate text-center text-[11px] font-medium text-ink-3">{b.day}</span>
              {open ? (
                <motion.div
                  role="tooltip"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 w-max max-w-[10rem] -translate-x-1/2 rounded-tile border border-rule bg-sheet px-2 py-1.5 text-caption text-ink shadow-[var(--shadow-warm)]"
                >
                  <span className="font-bold">{b.day}</span>
                  <br />
                  Before: {b.beforeLabel}
                  <br />
                  After: {b.afterLabel}
                </motion.div>
              ) : null}
            </div>
          );
        })}
      </motion.div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-caption text-ink-3">
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-sm border border-rule bg-paper-2" aria-hidden /> Before
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-sm bg-neem" aria-hidden /> After
        </span>
      </div>
    </StaggerItem>
  );
}

function AdherenceRing({ percent }: { percent: number }) {
  const reduced = useReducedMotion();
  const offset = 100 - Math.min(100, Math.max(0, percent)) * 0.92;

  return (
    <StaggerItem className="rounded-card border border-rule bg-sheet p-5 shadow-[0_1px_0_rgb(28_24_19/0.04)]">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <p className="text-caption font-bold uppercase tracking-wide text-ink-3">Adherence</p>
          <p className="text-body text-ink-2">This month</p>
        </div>
        <div className="relative size-14 shrink-0">
          <svg className="size-14 -rotate-90" viewBox="0 0 36 36" aria-hidden>
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="#EFE6D6"
              strokeWidth="3.5"
            />
            <motion.path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="#2E8A5E"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="100"
              initial={reduced ? { strokeDashoffset: offset } : { strokeDashoffset: 100 }}
              whileInView={{ strokeDashoffset: offset }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-mono text-caption font-medium text-neem-700">
            {percent}%
          </span>
        </div>
      </div>
      <p className="font-display text-h3 font-semibold leading-none tracking-tight text-ink">
        <CountUp value={percent} suffix="%" />
      </p>
      <p className="mt-2 text-body text-ink-3">22 of 24 mornings completed</p>
    </StaggerItem>
  );
}

function StreakCard({ streak }: { streak: number }) {
  const dots = [
    "neem",
    "neem",
    "neem",
    "rule",
    "neem",
    "neem",
    "neem-ring",
  ] as const;

  return (
    <StaggerItem className="rounded-card border border-rule bg-sheet p-5 shadow-[0_1px_0_rgb(28_24_19/0.04)]">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <p className="text-caption font-bold uppercase tracking-wide text-ink-3">Streak</p>
          <p className="text-body text-ink-2">Mornings in a row</p>
        </div>
        <div className="flex size-10 items-center justify-center rounded-full bg-dhoop-100 text-dhoop">
          <Flame className="size-6" aria-hidden />
        </div>
      </div>
      <p className="font-display text-h3 font-semibold leading-none tracking-tight text-ink">
        <CountUp value={streak} />
      </p>
      <button
        type="button"
        tabIndex={-1}
        className="mt-4 flex items-center gap-1.5"
        aria-label="Last seven days: Mon through Sun completed except Thursday rest"
      >
        {dots.map((d, i) => (
          <span
            key={i}
            className={`size-2.5 shrink-0 rounded-full ${
              d === "rule"
                ? "bg-rule"
                : d === "neem-ring"
                  ? "bg-neem ring-2 ring-dhoop ring-offset-1 ring-offset-sheet"
                  : "bg-neem"
            }`}
          />
        ))}
      </button>
      <p className="mt-2 text-caption text-ink-3">Thu guests · rest completed</p>
    </StaggerItem>
  );
}

function ArmRaisesCard({ done, goal }: { done: number; goal: number }) {
  const reduced = useReducedMotion();
  const pct = Math.min(1, done / goal);

  return (
    <StaggerItem className="rounded-card border border-rule bg-sheet p-5 shadow-[0_1px_0_rgb(28_24_19/0.04)]">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <p className="text-caption font-bold uppercase tracking-wide text-ink-3">Arm raises</p>
          <p className="text-body text-ink-2">Today · Video Companion</p>
        </div>
        <div className="flex size-10 items-center justify-center rounded-full bg-terracotta-50 text-terracotta">
          <Hand className="size-5" aria-hidden />
        </div>
      </div>
      <p className="font-display text-h3 font-semibold leading-none tracking-tight text-ink">
        <CountUp value={done} />
      </p>
      <p className="mt-2 text-body text-ink-3">
        On-device pose · goal <span className="font-mono tabular-nums">{goal}</span>
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper-2">
        <motion.div
          className="h-full origin-left rounded-full bg-terracotta"
          initial={reduced ? { scaleX: pct } : { scaleX: 0 }}
          whileInView={{ scaleX: pct }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </StaggerItem>
  );
}

export type OverviewMetricsProps = {
  adherence: number;
  streak: number;
  armDone: number;
  armGoal: number;
  painTrend?: readonly PainPoint[];
};

export function OverviewMetrics({
  adherence,
  streak,
  armDone,
  armGoal,
  painTrend = familySeed.painTrend,
}: OverviewMetricsProps) {
  return (
    <StaggerList className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 lg:gap-5">
      <AdherenceRing percent={adherence} />
      <StreakCard streak={streak} />
      <PainTrendChart trend={painTrend} />
      <ArmRaisesCard done={armDone} goal={armGoal} />
    </StaggerList>
  );
}