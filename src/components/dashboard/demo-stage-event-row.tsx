"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export function DemoStageEventRow({
  title,
  detail,
  time,
  index,
  className,
}: {
  title: string;
  detail: string;
  time: string;
  index: number;
  className?: string;
}) {
  return (
    <motion.li
      className={cn(
        "flex gap-3 rounded-lg border border-border bg-sheet px-3 py-3",
        className,
      )}
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 26, delay: index * 0.08 }}
    >
      <span className="mt-1 size-2 shrink-0 rounded-full bg-neem-700" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{title}</p>
        <p className="text-small text-ink-2">{detail}</p>
      </div>
      <time className="shrink-0 text-caption text-ink-2">{time}</time>
    </motion.li>
  );
}