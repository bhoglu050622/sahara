"use client";

import { useEffect, useState } from "react";
import { animate } from "motion/react";
import { cn } from "@/lib/utils";

export function AnimatedCount({
  value,
  suffix = "",
  className,
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let active = true;
    const controls = animate(0, value, {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        if (active) setDisplay(Math.round(v));
      },
    });
    return () => {
      active = false;
      controls.stop();
    };
  }, [value]);

  return (
    <span className={cn("tabular-nums", className)}>
      {display}
      {suffix}
    </span>
  );
}