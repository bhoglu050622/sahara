"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

export function SafetyInstantCard({ className }: { className?: string }) {
  const { t } = useI18n();
  const [armed, setArmed] = useState(false);

  return (
    <div id="safety" className={cn("flex h-full flex-col scroll-mt-28", className)}>
      <p className="font-mono text-caption font-semibold text-ink-3">Safety</p>
      <h3 className="mt-1 font-display text-title font-semibold">{t("landing.featSafetyTitle")}</h3>
      <p className="mt-2 text-small text-ink-2">{t("landing.featSafetyBody")}</p>
      <motion.button
        type="button"
        className="mt-4 flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-laal-600/25 bg-gradient-to-b from-sheet to-paper-2 p-5 text-center"
        onClick={() => setArmed((a) => !a)}
        aria-pressed={armed}
        aria-label="Preview instant stop response"
        whileTap={{ scale: 0.98 }}
      >
        <motion.span
          className="relative inline-flex size-20 items-center justify-center rounded-full bg-laal-600 text-2xl font-bold text-white shadow-lg"
          animate={armed ? { scale: [1, 1.06, 1] } : {}}
          transition={{ duration: 0.35 }}
        >
          9
          {armed ? (
            <motion.span
              className="absolute inset-0 rounded-full border-2 border-laal-400"
              initial={{ scale: 1, opacity: 0.8 }}
              animate={{ scale: 1.55, opacity: 0 }}
              transition={{ duration: 0.9, repeat: Infinity }}
            />
          ) : null}
        </motion.span>
        <p className="font-display text-title font-semibold text-ink">
          {armed ? "Stopped in under 300 ms" : 'Press 9 or say "Ruko"'}
        </p>
        <p className="max-w-[14rem] text-caption text-ink-2">
          Gemini safety net listens for red flags even when phrasing is unclear.
        </p>
        <Image src="/app/img/key9-stop.webp" alt="" width={120} height={80} className="rounded-md opacity-90" aria-hidden />
      </motion.button>
      <Link
        href="/safety"
        className="mt-4 text-small font-semibold text-pen underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {t("safety.pageTitle")}
      </Link>
    </div>
  );
}