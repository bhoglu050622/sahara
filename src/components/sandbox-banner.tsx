"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";
import type { PrototypeChipKind } from "@/lib/demo-rung";

type HealthRung = {
  prototypeChip?: PrototypeChipKind;
  rung?: number;
};

function usePrototypeChip(): PrototypeChipKind {
  const [chip, setChip] = useState<PrototypeChipKind>("browser");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health")
      .then((r) => r.json() as Promise<HealthRung>)
      .then((data) => {
        if (!cancelled && data.prototypeChip) setChip(data.prototypeChip);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return chip;
}

function chipLabel(chip: PrototypeChipKind, t: (key: import("@/lib/i18n").MessageKey) => string): string {
  if (chip === "live") return t("prototype.chip.live");
  if (chip === "keypad") return t("prototype.chip.keypad");
  if (chip === "replay") return t("prototype.chip.replay");
  return t("prototype.chip.browser");
}

/** Small honesty chip for app headers (replaces the full-width black sandbox bar). */
export function PrototypeModeChip({ className }: { className?: string }) {
  const { t } = useI18n();
  const chip = usePrototypeChip();
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-xs border border-rule bg-paper-2 px-2 py-1 text-caption font-semibold text-ink",
        className,
      )}
      role="status"
      data-testid="prototype-mode-chip"
      aria-label={t("prototype.modeChipAria")}
    >
      {chipLabel(chip, t)}
    </span>
  );
}

/** @deprecated Full-width strip — prefer PrototypeModeChip in headers. */
export function PrototypeStrip() {
  return null;
}

/** @deprecated name — use PrototypeModeChip */
export const SandboxBanner = PrototypeStrip;