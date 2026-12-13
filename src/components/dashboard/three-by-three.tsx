"use client";

import { formatWeekMornings } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";
import { isLatinMarketingUi } from "@/lib/i18n";

export function ThreeByThreeTile({ weekDone }: { weekDone: number }) {
  const { locale, pick } = useI18n();
  const value = formatWeekMornings(weekDone, isLatinMarketingUi(locale));
  const fullWeek = weekDone >= 7;
  return (
    <div data-testid="three-by-three-tile">
      <p className="text-base text-muted-foreground">{pick("Full mornings (7 days)", "पूरी सुबह (7 दिन)")}</p>
      <p
        className={cn(
          "mt-1 font-[family-name:var(--font-display)] text-[2.75rem] leading-none font-bold tabular-nums",
          fullWeek && "text-[#17603F]",
        )}
      >
        {value}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {pick("Mornings with all exercises done", "सारी कसरतें पूरी हुईं")}
      </p>
    </div>
  );
}