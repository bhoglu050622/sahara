"use client";

import { motion } from "motion/react";
import { InViewSection } from "@/components/landing/in-view-section";
import { LanguageShowcase } from "@/components/landing/language-showcase";
import { CompanionPreviewCard } from "@/components/landing/companion-preview-card";
import { WhatsAppSummaryCard } from "@/components/landing/whatsapp-summary-card";
import { SafetyInstantCard } from "@/components/landing/safety-instant-card";
import { PhysioProgramsCard } from "@/components/landing/physio-programs-card";
import { useI18n } from "@/components/i18n-provider";

export function FeaturesBento() {
  const { t } = useI18n();
  return (
    <InViewSection id="features" className="px-5 py-14 md:px-8 md:py-24">
      <div className="mx-auto max-w-[1240px]">
        <p className="font-mono text-small font-semibold uppercase tracking-wider text-ink-3">
          {t("landing.featuresOverline")}
        </p>
        <h2 className="mt-2 max-w-2xl font-display text-h3 font-semibold text-balance md:text-h2">
          {t("landing.featuresTitle")}
        </h2>
        <motion.div
          className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-6 lg:grid-rows-[auto_auto]"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.35 }}
        >
          <div className="rounded-xl border border-rule bg-sheet p-5 md:col-span-2 lg:col-span-3 lg:row-span-2 lg:p-6">
            <LanguageShowcase />
          </div>
          <div className="rounded-xl border border-rule bg-sheet p-5 lg:col-span-3 lg:p-6">
            <CompanionPreviewCard />
          </div>
          <div className="rounded-xl border border-rule bg-sheet p-5 lg:col-span-3 lg:p-6">
            <WhatsAppSummaryCard />
          </div>
          <div className="rounded-xl border border-rule bg-sheet p-5 lg:col-span-3 lg:p-6">
            <SafetyInstantCard />
          </div>
          <div className="rounded-xl border border-rule bg-sheet p-5 lg:col-span-3 lg:p-6">
            <PhysioProgramsCard />
          </div>
        </motion.div>
      </div>
    </InViewSection>
  );
}