"use client";

import { Hand } from "lucide-react";
import { PressSpring } from "@/components/ui/motion-primitives";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

export function SessionStopBar({ className, onStop }: { className?: string; onStop: () => void }) {
  const { pick } = useI18n();
  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 z-30 mx-auto max-w-[960px] px-4 pb-[env(safe-area-inset-bottom)]",
        className,
      )}
      style={{ bottom: "var(--session-stop-offset, calc(var(--elder-nav-height) + 0.5rem))" }}
    >
      <div className="pointer-events-auto space-y-2">
        <p className="text-center text-elder text-ink-2">
          <span lang="hi">{pick('Anytime press 9 or say “Ruko”', "कभी भी 9 दबाएँ या बोलें “रुको”")}</span>
        </p>
        <PressSpring
          type="button"
          onClick={onStop}
          className="flex min-h-[5.5rem] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-card border-2 border-laal-dark bg-laal px-4 text-center text-elder font-semibold text-white shadow-warm focus-visible:outline focus-visible:outline-[5px] focus-visible:outline-terracotta focus-visible:outline-offset-[3px]"
          aria-label={pick("Stop exercise — key 9", "कसरत रोकें — बटन 9")}
        >
          <span className="inline-flex items-center gap-2 text-[1.375rem] leading-tight">
            <Hand className="size-7 shrink-0" aria-hidden strokeWidth={1.75} />
            STOP · 9
          </span>
          <span lang="hi" className="text-base font-medium text-white/90">
            {pick("Pause immediately", "तुरंत रुक जाइए")}
          </span>
        </PressSpring>
      </div>
    </div>
  );
}