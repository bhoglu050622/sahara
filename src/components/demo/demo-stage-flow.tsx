"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import type { DemoRung } from "@/lib/demo-rung";
import { useI18n } from "@/components/i18n-provider";
import type { MessageKey } from "@/lib/i18n";
import { RungChip } from "@/components/demo/rung-chip";
import { ScenarioCards } from "@/components/demo/scenario-cards";
import { SafetyProbe } from "@/components/demo/safety-probe";
import { ReplayPlayer } from "@/components/demo/replay-player";
import { DemoCastCards } from "@/components/demo/demo-cast-cards";
import { DemoStatusPill } from "@/components/demo/demo-status-pill";
import { DemoStageStepBar } from "@/components/demo/demo-stage-step-bar";
import { DemoWhatsAppStage } from "@/components/demo/demo-whatsapp-stage";
import { DemoDashboardStage } from "@/components/demo/demo-dashboard-stage";
import {
  clampDemoStage,
  demoStageDelta,
  demoStageFromArrowKey,
  type DemoStageId,
} from "@/components/demo/demo-stage-nav";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SUBTITLE_KEYS: Record<DemoStageId, MessageKey> = {
  1: "demo.stage1.subtitle",
  2: "demo.stage2.subtitle",
  3: "demo.stage3.subtitle",
  4: "demo.stage4.subtitle",
  5: "demo.stage5.subtitle",
};

const TITLE_KEYS: Record<DemoStageId, MessageKey> = {
  1: "demo.stage1.title",
  2: "demo.stage2.title",
  3: "demo.stage3.title",
  4: "demo.stage4.title",
  5: "demo.stage5.title",
};

function panelVariants(direction: number) {
  return {
    initial: { opacity: 0, x: direction >= 0 ? 28 : -28 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: direction >= 0 ? -28 : 28 },
  };
}

export function DemoStageFlow({
  rung,
  onRungChange,
  rungHint,
}: {
  rung: DemoRung;
  onRungChange: (r: DemoRung) => void;
  rungHint: string;
}) {
  const { t } = useI18n();
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(0);

  const goToStep = useCallback((target: number) => {
    setStep((prev) => {
      const delta = demoStageDelta(prev, target);
      setDirection(delta);
      return clampDemoStage(target);
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const next = demoStageFromArrowKey(e.key, step);
      if (next != null) {
        e.preventDefault();
        goToStep(next);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goToStep, step]);

  const current = clampDemoStage(step);
  const variants = useMemo(() => panelVariants(direction), [direction]);

  return (
    <MotionConfig reducedMotion="user">
      <DemoStageStepBar step={current} onStepChange={goToStep} />
      <motion.div layout className="mt-6 space-y-6" data-testid="demo-stage-flow">
        <div className="flex flex-wrap items-center gap-3">
          <DemoStatusPill rung={rung} />
          <button
            type="button"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
            data-testid="demo-replay-quick"
            onClick={() => {
              onRungChange(3);
              goToStep(1);
            }}
            aria-pressed={rung === 3}
          >
            {t("demo.replayQuick")}
          </button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={current}
            data-testid={`demo-stage-panel-${current}`}
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            <header className="space-y-2">
              <h2 className="text-2xl font-semibold text-ink">{t(TITLE_KEYS[current as DemoStageId])}</h2>
              <p className="max-w-2xl text-body text-ink-2">{t(SUBTITLE_KEYS[current as DemoStageId])}</p>
            </header>

            {current === 1 ? (
              <>
                <DemoCastCards />
                <RungChip rung={rung} onRungChange={onRungChange} />
                <p className="text-small text-ink-2" data-testid="judge-rung-hint">
                  {rungHint}
                </p>
                <ScenarioCards rung={rung} />
                {rung === 3 ? <ReplayPlayer /> : null}
                <SafetyProbe />
              </>
            ) : null}

            {current === 2 ? (
              <div className="space-y-4">
                <Link
                  href="/elder/session?start=1&rung=2"
                  className={cn(buttonVariants({ variant: "default", size: "lg" }))}
                  data-testid="demo-voice-call-primary"
                >
                  {t("demo.stage2.primaryCta")}
                </Link>
                <p className="text-small text-ink-2">{t("demo.stage2.scenariosHint")}</p>
                <ScenarioCards rung={rung} />
              </div>
            ) : null}

            {current === 3 ? (
              <div className="space-y-4 rounded-lg border border-border bg-sheet p-5">
                <p className="text-body font-medium text-ink">{t("demo.stage3.judgeCue")}</p>
                <p className="text-small text-ink-2">{t("demo.stage3.hudCue")}</p>
                <div className="flex flex-wrap gap-2">
                  <Link href="/app/video-call" className={cn(buttonVariants({ variant: "default" }))}>
                    {t("demo.stage3.openSameTab")}
                  </Link>
                  <a
                    href="/app/video-call"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(buttonVariants({ variant: "outline" }))}
                  >
                    {t("demo.stage3.openNewTab")}
                  </a>
                </div>
              </div>
            ) : null}

            {current === 4 ? <DemoWhatsAppStage /> : null}

            {current === 5 ? <DemoDashboardStage active /> : null}
          </motion.section>
        </AnimatePresence>

        <p className="text-small text-ink-2">
          <Link href="/safety" className="text-neem-800 underline">
            {t("demo.linkSafetyEval")}
          </Link>
          {" · "}
          <Link href="/elder/session" className="text-neem-800 underline">
            {t("demo.linkCallScreen")}
          </Link>
        </p>
      </motion.div>
    </MotionConfig>
  );
}