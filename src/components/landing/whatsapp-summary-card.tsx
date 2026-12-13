"use client";

import Image from "next/image";
import { motion, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { CAST, WEEK_METRICS } from "@/v4/contracts";
import { cn } from "@/lib/utils";

export function WhatsAppSummaryCard({ className }: { className?: string }) {
  const [pulse, setPulse] = useState(false);
  const scale = useSpring(1, { stiffness: 280, damping: 18 });

  useEffect(() => {
    const id = setInterval(() => setPulse((p) => !p), 3200);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    scale.set(pulse ? 1.02 : 1);
  }, [pulse, scale]);

  return (
    <div className={cn("flex h-full flex-col", className)}>
      <p className="font-mono text-caption font-semibold text-ink-3">WhatsApp</p>
      <h3 className="mt-1 font-display text-title font-semibold">Morning summary for {CAST.son.name.en}</h3>
      <motion.div
        style={{ scale }}
        className="mt-4 flex-1 rounded-xl border border-[#25D366]/35 bg-[#e7f7ed] p-4 shadow-sm"
      >
        <div className="flex items-center gap-2 border-b border-[#25D366]/20 pb-3">
          <Image src="/app/img/phone-whatsapp.webp" alt="" width={36} height={36} className="size-9 rounded-lg" aria-hidden />
          <div>
            <p className="text-small font-semibold text-ink">Sahara</p>
            <p className="text-caption text-ink-3">Today · 7:41 AM</p>
          </div>
        </div>
        <p className="mt-3 text-small leading-relaxed text-ink">
          <strong>{CAST.elder.salutation.en}</strong> finished today&apos;s session — {WEEK_METRICS.morningsCompleted}/7
          mornings this week ({WEEK_METRICS.minutesThisWeek} mins). Energy steady; pain reported{" "}
          {WEEK_METRICS.todayPain}/5.
        </p>
        <p className="mt-3 rounded-lg bg-sheet/80 p-3 text-caption leading-relaxed text-ink-2">
          <span className="font-semibold text-ink">{CAST.physio.name.en}</span> — weekly note: keep seated marches
          gentle; add ankle circles on low-pain days.
        </p>
        <div className="mt-3 flex justify-end">
          <Image src="/kit/svg/wa-ticks.svg" alt="Message delivered" width={18} height={12} className="opacity-70" />
        </div>
      </motion.div>
    </div>
  );
}