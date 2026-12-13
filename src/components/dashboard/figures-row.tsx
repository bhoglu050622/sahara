"use client";

import type { ReactNode } from "react";
import type { ConsentRecord, PainLevel } from "@/lib/types";
import { PAIN_LABEL } from "@/lib/summary";
import { consentChipText } from "@/lib/consent-display";
import { isLatinMarketingUi } from "@/lib/i18n";
import { useI18n } from "@/components/i18n-provider";
import { ThreeByThreeTile } from "./three-by-three";
import { cn } from "@/lib/utils";

function FigureColumn({
  children,
  className,
  bordered,
}: {
  children: ReactNode;
  className?: string;
  bordered?: boolean;
}) {
  return (
    <div className={cn("py-1 pr-4 pb-4 md:pl-[18px]", bordered && "border-l border-[var(--rule,#DCCFBB)] md:border-l", className)}>
      {children}
    </div>
  );
}

export function FiguresRow({
  weekDone,
  safeStreak,
  lastPain,
  consent,
}: {
  weekDone: number;
  safeStreak: number;
  lastPain: PainLevel | null;
  consent: ConsentRecord | null;
}) {
  const { locale, pick } = useI18n();
  const en = isLatinMarketingUi(locale);
  const painLabel = lastPain ? (en ? PAIN_LABEL[lastPain].en : PAIN_LABEL[lastPain].hi) : "—";
  const consentLabel = consentChipText(consent, locale);

  return (
    <div
      data-testid="figures-row"
      className="mt-6 grid grid-cols-2 gap-y-4 border-b border-[var(--rule,#DCCFBB)] md:grid-cols-4"
    >
      <FigureColumn className="md:pl-0">
        <ThreeByThreeTile weekDone={weekDone} />
      </FigureColumn>
      <FigureColumn bordered className="max-md:border-l max-md:pl-[18px]">
        <p className="text-base text-muted-foreground">{pick("Last pain after call", "पिछली कॉल के बाद दर्द")}</p>
        <p className="mt-1 font-[family-name:var(--font-display)] text-[2.75rem] leading-none font-bold">{painLabel}</p>
        <p className="mt-1 text-sm text-muted-foreground">{pick("self-reported comfort", "खुद बताया")}</p>
      </FigureColumn>
      <FigureColumn bordered className="max-md:border-l-0 max-md:pl-0">
        <p className="text-base text-muted-foreground">{pick("Streak", "लगातार")}</p>
        <p className="mt-1 font-[family-name:var(--font-display)] text-[2.75rem] leading-none font-bold tabular-nums">{safeStreak}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {pick(safeStreak === 1 ? "safe day in a row" : "safe days in a row", "सुरक्षित दिन लगातार")}
        </p>
      </FigureColumn>
      <FigureColumn bordered>
        <p className="text-base text-muted-foreground">{pick("Consent", "सहमति")}</p>
        {consentLabel ? (
          <p data-testid="consent-chip" className="mt-2 text-sm leading-snug text-foreground">
            {consentLabel}
          </p>
        ) : (
          <p data-testid="consent-chip" className="mt-2 text-sm leading-snug text-amber-950">
            {pick("Not agreed yet", "अभी हाँ नहीं")}
          </p>
        )}
        <p className="mt-1 text-sm text-muted-foreground">{pick("elder-first ledger", "पहले बुज़ुर्ग की सहमति")}</p>
      </FigureColumn>
    </div>
  );
}