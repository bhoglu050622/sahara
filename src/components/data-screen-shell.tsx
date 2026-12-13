"use client";

import type { ReactNode } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/i18n-provider";
import type { DataScreenPhase } from "@/lib/data-screen-state";
import { cn } from "@/lib/utils";

export type DataScreenVariant = "dashboard" | "whatsapp" | "history" | "integrations" | "schedule";

export function DataScreenShell({
  phase,
  variant,
  onRetry,
  emptyAction,
  children,
}: {
  phase: DataScreenPhase;
  variant: DataScreenVariant;
  onRetry?: () => void;
  emptyAction?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useI18n();

  if (phase === "loading") {
    return (
      <div data-testid={`data-screen-${variant}-loading`} aria-busy="true">
        <DataScreenSkeleton variant={variant} />
      </div>
    );
  }

  if (phase === "error") {
    return (
      <span
        data-testid={`data-screen-${variant}-error`}
        className="block space-y-4 rounded-lg border border-rule bg-sheet p-6"
        role="alert"
      >
        <p className="text-body font-semibold text-ink">{t("dataScreen.errorTitle")}</p>
        <p className="text-small text-ink-2">{t("dataScreen.errorBody")}</p>
        <Button type="button" className="min-h-11 px-4 text-base" onClick={() => onRetry?.()}>
          <RefreshCw className="size-4" aria-hidden />
          {t("dataScreen.retry")}
        </Button>
      </span>
    );
  }

  if (phase === "empty") {
    return (
      <span
        data-testid={`data-screen-${variant}-empty`}
        className="block space-y-4 rounded-lg border border-dashed border-rule bg-paper p-6 text-center"
      >
        <p className="font-display text-xl font-semibold text-ink">{t(`dataScreen.${variant}EmptyTitle`)}</p>
        <p className="text-body text-ink-2">{t(`dataScreen.${variant}EmptyBody`)}</p>
        {emptyAction ? <div className="flex justify-center pt-2">{emptyAction}</div> : null}
      </span>
    );
  }

  return <>{children}</>;
}

export function DataScreenSkeleton({ variant }: { variant: DataScreenVariant }) {
  const bar = "animate-pulse rounded-xs bg-paper-2";
  if (variant === "dashboard") {
    return (
      <div className="space-y-6">
        <div className={cn(bar, "h-10 w-2/3 max-w-md")} />
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className={cn(bar, "h-24")} />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className={cn(bar, "h-72")} />
          <div className={cn(bar, "h-96")} />
        </div>
      </div>
    );
  }
  if (variant === "whatsapp") {
    return (
      <div className="space-y-4">
        <div className={cn(bar, "h-14 w-full max-w-lg")} />
        <div className={cn(bar, "h-[min(420px,55vh)] w-full max-w-lg")} />
      </div>
    );
  }
  if (variant === "history") {
    return (
      <div className="space-y-4">
        <div className={cn(bar, "h-8 w-48")} />
        {[1, 2, 3].map((i) => (
          <div key={i} className={cn(bar, "h-36")} />
        ))}
      </div>
    );
  }
  if (variant === "integrations") {
    return (
      <div className="space-y-4">
        <div className={cn(bar, "h-8 w-64")} />
        <div className={cn(bar, "h-40")} />
        <div className={cn(bar, "h-56")} />
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className={cn(bar, "h-40 max-w-md")} />
      <div className={cn(bar, "h-12 w-32")} />
    </div>
  );
}

/** Lightweight spinner for inline use outside DataScreenShell */
export function DataScreenSpinner({ label }: { label: string }) {
  return <Loader2 className="size-8 animate-spin text-ink-2" aria-label={label} />;
}