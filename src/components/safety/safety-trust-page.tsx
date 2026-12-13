"use client";

import { PaperGrain } from "@/components/hydrogen/paper-grain";
import { PageTransition } from "@/components/ui/motion-primitives";
import type { SafetyEvalReport } from "@/lib/safety-eval-report";
import { SafetyNav } from "@/components/pages/safety/safety-nav";
import { SafetyHero } from "@/components/pages/safety/safety-hero";
import { DoesColumns } from "@/components/pages/safety/does-columns";
import { StopNineSection } from "@/components/pages/safety/stop-nine-section";
import { RedFlagCards } from "@/components/pages/safety/red-flag-cards";
import { PrivacySection } from "@/components/pages/safety/privacy-section";
import { PhysioReview } from "@/components/pages/safety/physio-review";
import { SafetyEvidence } from "@/components/pages/safety/safety-evidence";
import { EmergencyBand } from "@/components/pages/safety/emergency-band";
import { SafetySiteFooter } from "@/components/pages/safety/safety-footer";

export function SafetyTrustPage({ report }: { report: SafetyEvalReport }) {
  return (
    <div data-page="safety" className="relative min-h-screen min-w-0 overflow-x-clip bg-paper text-ink">
      <PaperGrain />
      <PageTransition className="relative z-10 min-w-0">
        <SafetyNav />
        <main data-testid="safety-page" className="min-w-0">
          <SafetyHero />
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