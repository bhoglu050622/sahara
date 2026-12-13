"use client";

import { useEffect, useState } from "react";
import type { DemoRung } from "@/lib/demo-rung";
import { cn } from "@/lib/utils";
import { useDebug } from "@/lib/debug";
import { useI18n } from "@/components/i18n-provider";
import { HowThisWorks } from "@/components/how-this-works";

const DEBUG_LABELS: Record<DemoRung, string> = {
  0: "L0 · live phone",
  1: "L1 · browser · gateway STT",
  2: "L2 · browser · local engine",
  3: "L3 · replay",
};

type DemoMode = "live" | "browser" | "replay";

function rungToMode(r: DemoRung): DemoMode {
  if (r === 0) return "live";
  if (r === 3) return "replay";
  return "browser";
}

type DeepHealth = {
  suggestedRung?: DemoRung;
  suggestedReason?: string;
};

export function RungChip({
  rung,
  onRungChange,
}: {
  rung: DemoRung;
  onRungChange: (r: DemoRung) => void;
}) {
  const debug = useDebug();
  const { t } = useI18n();
  const [reason, setReason] = useState<string | null>(null);
  const [latency, setLatency] = useState<{ count: number; p50: number; p90: number } | null>(null);
  const mode = rungToMode(rung);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health?deep=1")
      .then((r) => r.json() as Promise<DeepHealth>)
      .then((data) => {
        if (cancelled) return;
        if (typeof data.suggestedReason === "string") setReason(data.suggestedReason);
        if (typeof data.suggestedRung === "number" && data.suggestedRung >= 0 && data.suggestedRung <= 3) {
          onRungChange(data.suggestedRung as DemoRung);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!debug) return;
    let cancelled = false;
    fetch("/api/metrics/latency")
      .then((r) => r.json() as Promise<{ count: number; p50: number; p90: number }>)
      .then((data) => {
        if (!cancelled) setLatency(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [debug]);

  const modes: { id: DemoMode; label: string; rung: DemoRung }[] = [
    { id: "live", label: t("demo.modeLivePhone"), rung: 0 },
    { id: "browser", label: t("demo.modeBrowser"), rung: 2 },
    { id: "replay", label: t("demo.modeReplay"), rung: 3 },
  ];

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-sheet p-4" data-testid="judge-rung-chip">
      <span className="text-small font-semibold text-ink">{t("demo.modePicker")}</span>
      <div className="flex flex-wrap items-center gap-2">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            data-testid={`judge-mode-${m.id}`}
            className={cn(
              "rounded-md border px-3 py-2 text-small font-semibold",
              mode === m.id ? "border-neem-700 bg-neem-700 text-sheet" : "border-ink/15 bg-paper text-ink",
            )}
            onClick={() => onRungChange(m.rung)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="text-small text-ink-2">{t("demo.rungReasonProduct")}</p>
      {debug && latency ? (
        <p className="font-mono text-caption text-ink-2" data-testid="latency-debug-stats">
          voice_to_voice_ms · n={latency.count} · p50={latency.p50} · p90={latency.p90}
        </p>
      ) : null}
      {debug && reason ? (
        <HowThisWorks defaultOpen>
          <p className="font-mono text-caption whitespace-pre-wrap">{reason}</p>
          <div className="mt-3 flex flex-wrap gap-1">
            {([0, 1, 2, 3] as const).map((r) => (
              <button
                key={r}
                type="button"
                data-testid={`judge-rung-${r}`}
                className={cn(
                  "rounded-xs border px-2 py-1 font-mono text-caption",
                  rung === r ? "border-neem-700 bg-neem-700 text-sheet" : "border-ink/15 bg-paper text-ink",
                )}
                onClick={() => onRungChange(r)}
              >
                {DEBUG_LABELS[r]}
              </button>
            ))}
          </div>
        </HowThisWorks>
      ) : null}
    </div>
  );
}