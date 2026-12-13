"use client";

import type { DemoRung } from "@/lib/demo-rung";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";

function rungStatusKey(rung: DemoRung): "demo.status.demo" | "demo.status.live" | "demo.status.replay" {
  if (rung === 0) return "demo.status.live";
  if (rung === 3) return "demo.status.replay";
  return "demo.status.demo";
}

export function DemoStatusPill({ rung }: { rung: DemoRung }) {
  const { t } = useI18n();
  const key = rungStatusKey(rung);
  return (
    <span
      data-testid="demo-status-pill"
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-caption font-semibold tracking-wide",
        rung === 0 && "bg-amber-100 text-amber-950 ring-1 ring-amber-300",
        rung === 3 && "bg-violet-100 text-violet-950 ring-1 ring-violet-300",
        rung !== 0 && rung !== 3 && "bg-neem-100 text-neem-900 ring-1 ring-neem-300",
      )}
    >
      {t(key)}
    </span>
  );
}