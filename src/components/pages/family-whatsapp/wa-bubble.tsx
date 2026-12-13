"use client";

import { CheckCheck, ShieldCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ThreadMessage } from "./seed-messages";
import { cn } from "@/lib/utils";

export function WaBubble({
  message,
  animateEnter,
}: {
  message: ThreadMessage;
  animateEnter?: boolean;
}) {
  const reduced = useReducedMotion();
  const inbound = message.inbound;
  const failed = message.status === "failed";
  const pending = message.status === "pending";

  const body = (
    <div
      className={cn(
        "max-w-[88%] rounded-tile px-3.5 py-2.5 shadow-sm",
        inbound
          ? "rounded-tl-sm border border-black/5 bg-wa-in"
          : "ml-auto rounded-tr-sm bg-wa-out",
        failed && "ring-2 ring-laal/40",
      )}
    >
      {message.kind === "safety" ? (
        <span className="mb-1.5 inline-flex min-h-[22px] items-center gap-1 rounded-full bg-laal-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-laal">
          <ShieldCheck className="size-3" aria-hidden />
          Safety
        </span>
      ) : null}
      <p className="text-[15px] leading-snug text-ink">{message.text}</p>
      {message.devanagari ? (
        <p className="mt-1 font-devanagari text-caption text-ink-3" lang="hi">
          {message.devanagari}
        </p>
      ) : null}
      <div className="mt-1 flex flex-wrap items-center justify-end gap-1">
        {failed ? (
          <span className="text-[11px] font-semibold text-laal">Not delivered</span>
        ) : pending ? (
          <span className="text-[11px] text-ink-3">Sending…</span>
        ) : null}
        <span className="font-mono text-[11px] text-ink-3">{message.time}</span>
        {!inbound && !failed ? (
          <CheckCheck className="size-3.5 text-wa-tick" aria-label="Read" />
        ) : null}
      </div>
    </div>
  );

  if (!animateEnter || reduced) return body;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
    >
      {body}
    </motion.div>
  );
}