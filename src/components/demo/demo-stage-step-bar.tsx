"use client";

import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";
import type { MessageKey } from "@/lib/i18n";
import { DEMO_STAGE_IDS, clampDemoStage, nextDemoStage, prevDemoStage, type DemoStageId } from "./demo-stage-nav";
import { buttonVariants } from "@/components/ui/button";

const STEP_TITLE_KEYS: Record<DemoStageId, MessageKey> = {
  1: "demo.stage1.title",
  2: "demo.stage2.title",
  3: "demo.stage3.title",
  4: "demo.stage4.title",
  5: "demo.stage5.title",
};

export function DemoStageStepBar({
  step,
  onStepChange,
}: {
  step: number;
  onStepChange: (next: number) => void;
}) {
  const { t } = useI18n();
  const current = clampDemoStage(step);

  return (
    <div
      className="sticky top-0 z-20 -mx-4 border-b border-border bg-[#FAF6F1]/95 px-4 py-3 backdrop-blur-sm"
      data-testid="demo-stage-step-bar"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-3">
        <p className="text-caption font-semibold uppercase tracking-wide text-neem-800">
          {t("demo.stage.stepPrefix")} {current} {t("demo.stage.stepSuffix")}
        </p>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("demo.stage.barAria")}>
          {DEMO_STAGE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={id === current}
              data-testid={`demo-stage-tab-${id}`}
              className={cn(
                "rounded-full px-3 py-1.5 text-small font-semibold transition-colors",
                id === current ? "bg-neem-800 text-sheet" : "bg-sheet text-ink ring-1 ring-border hover:bg-paper",
              )}
              onClick={() => onStepChange(id)}
            >
              <span className="sr-only">{t(STEP_TITLE_KEYS[id])}</span>
              <span aria-hidden>{id}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={current <= 1}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "disabled:opacity-40")}
            onClick={() => onStepChange(prevDemoStage(current))}
            data-testid="demo-stage-back"
          >
            {t("demo.stage.back")}
          </button>
          <button
            type="button"
            disabled={current >= 5}
            className={cn(buttonVariants({ variant: "default", size: "sm" }), "disabled:opacity-40")}
            onClick={() => onStepChange(nextDemoStage(current))}
            data-testid="demo-stage-next"
          >
            {t("demo.stage.next")}
          </button>
        </div>
      </div>
    </div>
  );
}