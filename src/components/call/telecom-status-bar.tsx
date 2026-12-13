"use client";

import { cn } from "@/lib/utils";
import type { IvrStage } from "@/lib/conversation/engine-meta";
import { telecomSteps } from "@/lib/conversation/telecom-steps";
import { useDebug } from "@/lib/debug";
import { useI18n } from "@/components/i18n-provider";
import type { MessageKey } from "@/lib/i18n";

const PRODUCT_STEP_KEYS: Record<IvrStage, MessageKey> = {
  ringing: "call.step.ringing",
  answered: "call.step.answered",
  gather: "call.step.listening",
  safety_halt: "call.step.stopped",
  hangup: "call.step.ended",
  wa_dispatch: "call.step.familyAlert",
};

export function TelecomStatusBar({
  stage,
  dispatching,
  halted,
  gatherTag,
}: {
  stage: IvrStage;
  dispatching?: boolean;
  halted?: boolean;
  /** Locale tag — only shown in ?debug=1 */
  gatherTag?: string;
}) {
  const debug = useDebug();
  const { t } = useI18n();
  const steps = telecomSteps(stage, { dispatching, halted, gatherTag: debug ? gatherTag : undefined });
  const separator = debug ? "→" : "·";

  return (
    <div
      className={cn(
        "overflow-x-auto rounded-md border border-rule bg-paper-2 p-2 text-small font-medium text-ink [-webkit-overflow-scrolling:touch]",
        debug && "font-mono text-xs",
      )}
      aria-label={t("call.ivrTitle")}
      data-testid="call-stage-rail"
    >
      <div className="flex min-w-max flex-nowrap items-center gap-1">
        {steps.map((s, i) => {
          const label = debug ? s.label : t(PRODUCT_STEP_KEYS[s.id]);
          if (!debug && s.state === "skipped") return null;
          return (
            <span key={s.id} className="flex items-center gap-1">
              {i > 0 && <span className="text-ink-3" aria-hidden>{separator}</span>}
              <span
                data-state={s.state}
                className={cn(
                  "rounded-xs px-2 py-1 transition-colors duration-300",
                  s.state === "done" && "bg-neem-700 text-white",
                  s.state === "active" && "bg-neem-500 text-white ring-1 ring-neem-300",
                  s.state === "halt" && "bg-laal-600 text-white",
                  s.state === "pending" && "border border-dashed border-ink-3 text-ink-2",
                  s.state === "skipped" && "text-ink-3 line-through",
                )}
              >
                {label}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}