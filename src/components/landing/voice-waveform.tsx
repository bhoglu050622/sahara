"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

const BAR_HEIGHTS = [0.35, 0.55, 0.85, 0.65, 0.45, 0.75, 0.5, 0.9, 0.4, 0.7];

export function VoiceWaveform({
  className,
  active = true,
  barCount = 8,
  "aria-hidden": ariaHidden = true,
}: {
  className?: string;
  active?: boolean;
  barCount?: number;
  "aria-hidden"?: boolean;
}) {
  const bars = BAR_HEIGHTS.slice(0, barCount);
  return (
    <div
      className={cn("flex h-8 items-end justify-center gap-[3px]", className)}
      aria-hidden={ariaHidden}
      role="presentation"
    >
      {bars.map((h, i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-neem-600/90"
          initial={{ height: 4 }}
          animate={
            active
              ? {
                  height: [4, Math.max(6, h * 28), 4 + h * 12, 4],
                }
              : { height: 4 + h * 8 }
          }
          transition={
            active
              ? {
                  duration: 0.9 + (i % 3) * 0.15,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.06,
                }
              : { duration: 0.2 }
          }
        />
      ))}
    </div>
  );
}