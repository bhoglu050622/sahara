"use client";

import { PageTransition } from "@/components/ui/motion-primitives";
import type { SafetyEvalReport } from "@/lib/safety-eval-report";
import { LandingNav } from "@/components/pages/landing/landing-nav";
import { SafetyHero } from "@/components/pages/safety/safety-hero";
import { SafetyArchitecture } from "@/components/pages/safety/safety-architecture";
import { DoesColumns } from "@/components/pages/safety/does-columns";
import { StopNineSection } from "@/components/pages/safety/stop-nine-section";
import { RedFlagCards } from "@/components/pages/safety/red-flag-cards";
import { PrivacySection } from "@/components/pages/safety/privacy-section";
import { PhysioReview } from "@/components/pages/safety/physio-review";
import { SafetyEvidence } from "@/components/pages/safety/safety-evidence";
import { EmergencyBand } from "@/components/pages/safety/emergency-band";
import { SafetySiteFooter } from "@/components/pages/safety/safety-footer";

/**
 * /safety — Stitch warm-editorial hero + three architecture cards, followed by the full
 * evidence trail (does/does-not, stop timeline, red flags, privacy, physio review, published
 * detection scores, emergency numbers). `.st-theme` remaps the older sections onto the new palette.
 */
export function SafetyTrustPage({ report }: { report: SafetyEvalReport }) {
  return (
    <div data-page="safety" className="st-theme relative min-h-screen min-w-0 overflow-x-clip antialiased">
      <LandingNav current="/safety" />
      <PageTransition className="relative min-w-0">
        <main data-testid="safety-page" className="min-w-0">
          <SafetyHero />
          <SafetyArchitecture />
          <DoesColumns />
          <StopNineSection />
          <RedFlagCards />
          <PrivacySection />
          <PhysioReview />
          <SafetyEvidence report={report} />
          <EmergencyBand />
        </main>
        <SafetySiteFooter />
      </PageTransition>
    </div>
  );
}
