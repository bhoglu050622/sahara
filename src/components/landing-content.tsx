"use client";

import { MotionConfig } from "motion/react";
import { MarketingHeader } from "@/components/marketing-header";
import { HeroEditorial } from "@/components/landing/hero-editorial";
import { HowMorningWorks } from "@/components/landing/how-morning-works";
import { FeaturesBento } from "@/components/landing/features-bento";
import { FinalCta } from "@/components/landing/final-cta";
import { LandingFooter } from "@/components/landing/landing-footer";
import { useI18n } from "@/components/i18n-provider";

export function LandingContent() {
  const { t } = useI18n();

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col overflow-x-clip bg-paper text-ink" data-page="landing">
        <MarketingHeader />
        <main className="overflow-x-clip break-words">
          <HeroEditorial />
          <HowMorningWorks />
          <FeaturesBento />
          <FinalCta />
        </main>
        <LandingFooter />
        <span className="sr-only">{t("landing.headline")}</span>
      </div>
    </MotionConfig>
  );
}