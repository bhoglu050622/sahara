"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { CheckCheck, HeartPulse, Play } from "lucide-react";
import { CAST } from "@/v4/contracts";

/** Full-stage calm state after STOP / PAIN: breathe, Rohit already alerted, one big Resume. */
export function SafetyCalmCard({
  reason,
  stoppedAt,
  onResume,
  children,
}: {
  reason: "stop" | "pain";
  stoppedAt: string;
  onResume: () => void;
  /** Optional follow-up (e.g. the pain check) shown above Resume. */
  children?: ReactNode;
}) {
  const son = CAST.son.name.en;
  const message =
    reason === "pain"
      ? `Papa ji reported strong knee pain at ${stoppedAt}. Sahara stopped the exercise and is with him.`
      : `Papa ji pressed STOP at ${stoppedAt}. Exercise paused, Sahara is checking in calmly.`;

  return (
    <motion.div
      role="alertdialog"
      aria-labelledby="calm-title"
      data-testid="safety-calm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-stage-bg/90 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md space-y-4 text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-neem/20 text-neem">
          <HeartPulse className="size-8" aria-hidden />
        </span>
        <div>
          <h2 id="calm-title" className="font-display text-[26px] font-semibold leading-tight text-stage-text">
            Stopped. Rest now, Papa ji.
          </h2>
          <p className="mt-1 text-[17px] text-stage-text-2">Breathe slowly. Nothing more until you are ready.</p>
          <p className="mt-1 font-devanagari text-[16px] text-stage-text-2" lang="hi">
            आराम से साँस लीजिए।
          </p>
        </div>

        <div className="rounded-2xl border border-stage-line bg-[#0b141a] p-3 text-left" data-testid="rohit-alert-preview">
          <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-neem">
            <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#25d366] text-[10px] font-bold text-[#0b141a]" aria-hidden>
              WA
            </span>
            {son} alerted on WhatsApp
          </p>
          <div className="mt-2 rounded-xl rounded-tl-sm bg-[#005c4b] px-3 py-2 text-[15px] leading-snug text-white">
            {message}
            <span className="mt-1 flex items-center justify-end gap-1 text-[11px] text-white/70">
              {stoppedAt} <CheckCheck className="size-3.5 text-[#53bdeb]" aria-hidden />
            </span>
          </div>
        </div>

        {children}

        <button
          type="button"
          onClick={onResume}
          data-testid="safety-resume"
          className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border border-stage-line bg-stage-surface px-6 text-[18px] font-semibold text-stage-text hover:border-stage-text-2/50"
        >
          <Play className="size-5" aria-hidden />
          I&apos;m okay — continue
        </button>
      </div>
    </motion.div>
  );
}
