"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { DemoStageEventRow } from "@/components/dashboard/demo-stage-event-row";
import { AnimatedCount } from "@/components/demo/animated-count";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function DemoDashboardStage({ active }: { active: boolean }) {
  const { t } = useI18n();

  const events = [
    {
      title: t("demo.dashboard.event1"),
      detail: t("demo.cast.papaJi"),
      time: "10:12",
    },
    {
      title: t("demo.dashboard.event2"),
      detail: t("demo.waPreview.msg2"),
      time: "10:14",
    },
    {
      title: t("demo.dashboard.event3"),
      detail: t("demo.cast.drNeha"),
      time: "10:18",
    },
  ];

  return (
    <div className="space-y-6" data-testid="demo-dashboard-stage">
      <div className="grid gap-4 sm:grid-cols-2">
        <DemoMetricCard
          label={t("demo.dashboard.metricAdherence")}
          value={active ? 86 : 0}
          suffix="%"
        />
        <DemoMetricCard label={t("demo.dashboard.metricLatency")} value={active ? 420 : 0} suffix=" ms" />
      </div>
      <ul className="space-y-2" aria-label={t("demo.stage5.title")}>
        {events.map((e, i) => (
          <DemoStageEventRow
            key={e.title}
            title={e.title}
            detail={e.detail}
            time={e.time}
            index={active ? i : 0}
          />
        ))}
      </ul>
      <Link href="/family" className={cn(buttonVariants({ variant: "default" }))} data-testid="demo-family-dashboard-link">
        {t("demo.stage5.openDashboard")}
      </Link>
    </div>
  );
}

function DemoMetricCard({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  return (
    <div className="rounded-lg border border-border bg-sheet p-4">
      <p className="text-small text-ink-2">{label}</p>
      <p className="mt-2 font-[family-name:var(--font-display)] text-4xl font-bold text-ink">
        <AnimatedCount value={value} suffix={suffix} />
      </p>
    </div>
  );
}