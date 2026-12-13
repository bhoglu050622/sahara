"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useI18n } from "@/components/i18n-provider";

export function FinalCta() {
  const { t } = useI18n();
  return (
    <section className="border-t border-rule bg-paper px-5 py-14 md:px-8 md:py-20">
      <motion.div
        className="mx-auto max-w-[640px] text-center"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="font-display text-h3 font-semibold text-balance md:text-h2">{t("landing.closeTitle")}</h2>
        <p className="mt-4 text-lead text-ink-2">Set a morning time once — Sahara handles the rest on any phone.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/signup"
            className="inline-flex min-h-14 items-center justify-center rounded-md bg-neem-700 px-8 text-lg font-semibold text-sheet hover:bg-neem-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neem-700"
          >
            {t("nav.getStarted")}
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-14 items-center justify-center rounded-md border border-ink/15 bg-sheet px-8 text-lg font-semibold hover:bg-paper-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {t("nav.login")}
          </Link>
        </div>
      </motion.div>
    </section>
  );
}