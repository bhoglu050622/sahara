"use client";

import { PhoneOff } from "lucide-react";
import { Reveal } from "@/components/ui/motion-primitives";

type PickFn = (en: string, hi: string) => string;

export function RukoReminder({ pick }: { pick: PickFn }) {
  return (
    <Reveal>
      <div
        className="flex min-h-14 w-full min-w-0 items-center gap-3 rounded-tile border border-rule bg-paper-2/80 px-4 py-3 text-elder text-ink-2 shadow-[0_1px_0_rgb(28_24_19/0.03)]"
        role="note"
      >
        <span
          className="flex size-12 shrink-0 items-center justify-center rounded-btn bg-sheet font-mono text-title font-bold tabular-nums text-terracotta ring-1 ring-rule"
          aria-hidden
        >
          9
        </span>
        <p className="min-w-0 flex-1 leading-snug">
          <span className="font-devanagari font-semibold text-ink" lang="hi">
            {pick('Press 9 anytime or say "Ruko"', "कभी भी 9 दबाएँ या बोलें “रुको”")}
          </span>
          <span className="mt-1 flex items-center gap-1.5 text-caption text-ink-3">
            <PhoneOff className="size-4 shrink-0" aria-hidden />
            <span lang="en">{pick("Pauses within 300 ms", "300 ms में रुक जाता है")}</span>
          </span>
        </p>
      </div>
    </Reveal>
  );
}