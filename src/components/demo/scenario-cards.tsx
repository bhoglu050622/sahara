"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { DemoRung } from "@/lib/demo-rung";
import { JUDGE_SCENARIOS, type JudgeScenarioId, type JudgeLane } from "@/lib/demo/judge-scenarios";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";
import type { MessageKey } from "@/lib/i18n";

function scenarioKey(id: JudgeScenarioId, part: "title" | "blurb"): MessageKey {
  return `demo.scenario.${id}.${part}` as MessageKey;
}

function scenarioHref(
  id: JudgeScenarioId,
  lane: JudgeLane,
  rung: DemoRung,
  gatewayPersona: string,
) {
  const params = new URLSearchParams({
    scenario: id,
    lane,
    rung: String(rung),
    start: "1",
    persona: gatewayPersona,
  });
  if (lane === "gateway" && rung === 1) params.set("mode", "gateway");
  return `/elder/session?${params.toString()}`;
}

function laneAndRung(rung: DemoRung): { lane: JudgeLane; engineRung: DemoRung } {
  if (rung === 0 || rung === 1) return { lane: "gateway", engineRung: rung === 0 ? 1 : rung };
  return { lane: "local", engineRung: rung === 3 ? 2 : rung };
}

export function ScenarioCards({ rung }: { rung: DemoRung }) {
  const { t } = useI18n();
  const { lane, engineRung } = laneAndRung(rung);

  return (
    <div className="grid gap-4 sm:grid-cols-2" data-testid="judge-scenario-cards">
      {JUDGE_SCENARIOS.map((s) => (
        <motion.article
          key={s.id}
          className="flex flex-col gap-3 rounded-lg border border-border bg-sheet p-4"
          data-testid={`judge-scenario-${s.id}`}
          whileHover={{ y: -3, transition: { duration: 0.15 } }}
          whileTap={{ scale: 0.99 }}
        >
          <h3 className="text-lg font-semibold text-ink">{t(scenarioKey(s.id, "title"))}</h3>
          <p className="text-small text-ink-2">{t(scenarioKey(s.id, "blurb"))}</p>
          <div className="mt-auto flex flex-wrap gap-2">
            <Link
              href={scenarioHref(s.id, lane, engineRung, s.gatewayPersona)}
              className={cn(buttonVariants({ variant: "default" }), "h-10")}
              data-testid={`judge-scenario-${s.id}-open`}
            >
              {t("nav.tryCall")}
            </Link>
          </div>
        </motion.article>
      ))}
    </div>
  );
}