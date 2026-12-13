"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, RefreshCw, Users } from "lucide-react";
import type { V4HealthReport } from "@/v4/health/report";
import { CountUp, PressSpring, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { AdminCard, adminFocus } from "@/components/pages/admin/admin-ui";

const HEALTH_URL = "/api/v4/health";

type OtpSummary = {
  total: number;
  delivered: number;
  failed: number;
};

type CustomerCounts = {
  elders: number;
  users: number;
  programs: number;
};

export function OpsMetrics({
  settingsMode,
  customerCounts,
}: {
  settingsMode: "demo" | "live" | null;
  customerCounts: CustomerCounts | null;
}) {
  const [report, setReport] = useState<V4HealthReport | null>(null);
  const [otp, setOtp] = useState<OtpSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [fade, setFade] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setFade(true);
    try {
      const [healthRes, otpRes] = await Promise.all([
        fetch(HEALTH_URL, { cache: "no-store" }),
        fetch("/api/admin/otp-log", { cache: "no-store" }),
      ]);
      if (healthRes.ok) {
        setReport((await healthRes.json()) as V4HealthReport);
      }
      if (otpRes.ok) {
        const body = (await otpRes.json()) as {
          entries?: { status: string }[];
        };
        const entries = body.entries ?? [];
        const delivered = entries.filter((e) => e.status === "delivered" || e.status === "sent").length;
        const failed = entries.filter((e) => e.status === "failed" || e.status === "error").length;
        setOtp({ total: entries.length, delivered, failed });
      }
    } finally {
      setLoading(false);
      window.setTimeout(() => setFade(false), 280);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(t);
  }, [refresh]);

  const providersReady = report
    ? Object.values(report.providers).filter((p) => p.status === "ready").length
    : 0;
  const providersTotal = report ? Object.keys(report.providers).length : 5;

  const modeLabel =
    settingsMode === "live" ? "Live" : settingsMode === "demo" ? "Test" : "—";

  const tiles = [
    {
      id: "mode",
      label: "Runtime mode",
      value: modeLabel,
      numeric: false,
      icon: Activity,
    },
    {
      id: "providers",
      label: "Providers ready",
      value: providersReady,
      suffix: `/${providersTotal}`,
      numeric: true,
      icon: Activity,
    },
    {
      id: "families",
      label: "Family users",
      value: customerCounts?.users ?? 0,
      numeric: true,
      icon: Users,
    },
    {
      id: "elders",
      label: "Elders in store",
      value: customerCounts?.elders ?? 0,
      numeric: true,
      icon: Users,
    },
    {
      id: "otp",
      label: "OTP attempts (log)",
      value: otp?.total ?? 0,
      sub:
        otp && otp.total > 0
          ? `${otp.delivered} ok · ${otp.failed} failed`
          : report
            ? `Checked ${formatChecked(report.checkedAt)}`
            : undefined,
      numeric: true,
      icon: RefreshCw,
    },
  ];

  return (
    <AdminCard
      title="Ops snapshot"
      description="Live counters from health and delivery logs. No secrets."
      actions={
        <PressSpring
          type="button"
          aria-label="Refresh metrics"
          disabled={loading}
          onClick={() => void refresh()}
          className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-btn border border-rule bg-paper-2 text-ink-2 transition-opacity hover:bg-sheet disabled:opacity-60 ${adminFocus} ${fade ? "opacity-60" : "opacity-100"}`}
        >
          <RefreshCw className={`size-5 ${loading ? "animate-spin" : ""}`} aria-hidden />
        </PressSpring>
      }
    >
      <StaggerList className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <StaggerItem key={tile.id}>
              <ButtonishMetric tile={tile} Icon={Icon} />
            </StaggerItem>
          );
        })}
      </StaggerList>
    </AdminCard>
  );
}

function ButtonishMetric({
  tile,
  Icon,
}: {
  tile: {
    label: string;
    value: string | number;
    suffix?: string;
    sub?: string;
    numeric: boolean;
  };
  Icon: typeof Activity;
}) {
  return (
    <div className="flex min-h-[88px] min-w-0 flex-col justify-between rounded-tile border border-rule bg-paper-2/80 p-4">
      <span className="flex items-center gap-2 text-caption font-semibold text-ink-3">
        <Icon className="size-4 shrink-0 text-terracotta" aria-hidden />
        {tile.label}
      </span>
      <span className="mt-2 font-mono text-2xl font-medium tabular-nums tracking-tight text-ink">
        {tile.numeric && typeof tile.value === "number" ? (
          <>
            <CountUp value={tile.value} />
            {tile.suffix ?? ""}
          </>
        ) : (
          tile.value
        )}
      </span>
      {tile.sub ? <span className="mt-1 font-mono text-caption text-ink-3">{tile.sub}</span> : null}
    </div>
  );
}

function formatChecked(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeStyle: "short",
      dateStyle: "medium",
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}