"use client";

import { PaperGrain } from "@/components/hydrogen/paper-grain";
import { LandingNav } from "@/components/pages/landing/landing-nav";
import { LandingHero } from "@/components/pages/landing/landing-hero";
import { LanguageRibbon } from "@/components/pages/landing/language-ribbon";
import { MorningStory } from "@/components/landing/morning-story";
import { LandingBento } from "@/components/pages/landing/landing-bento";
import {
  ClosingCta,
  LandingSiteFooter,
  TrustSafetySection,
  VideoCompanionBand,
} from "@/components/pages/landing/landing-bottom";

export function HydrogenLanding() {
  return (
    <div id="top" className="relative min-h-screen min-w-0 overflow-x-clip bg-paper text-ink">
      <PaperGrain />
      <div className="relative z-10 min-w-0">
        <main>
          <LandingNav />
          <LandingHero />
          <LanguageRibbon />
          <MorningStory />
          <LandingBento />
          <VideoCompanionBand />
          <TrustSafetySection />
          <ClosingCta />
        </main>
        <LandingSiteFooter />
      </div>
    </div>
  );
}