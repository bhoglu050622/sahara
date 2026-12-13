"use client";

import { ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/ui/motion-primitives";

export function SafetyStrip() {
  return (
    <Reveal>
      <section className="flex min-w-0 flex-col gap-3 rounded-card border border-rule bg-sheet px-5 py-4 shadow-[0_1px_0_rgb(28_24_19/0.04)] sm:flex-row sm:items-center sm:gap-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-laal-50 text-laal">
            <span className="font-display text-lg font-bold" aria-hidden>
              9
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-body font-bold text-ink sm:text-elder">Key 9 / Ruko safety is on</p>
            <p className="text-caption text-ink-3">Pauses in under 300 ms · Emergency contact: Rohit</p>
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-2 text-caption text-ink-3 sm:ml-auto">
          <ShieldCheck className="size-5 shrink-0 text-neem" aria-hidden />
          <span>Exercise companion, not a doctor · डॉक्टर नहीं</span>
        </div>
      </section>
    </Reveal>
  );
}