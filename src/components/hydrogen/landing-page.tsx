import { LandingNav } from "@/components/pages/landing/landing-nav";
import { LandingHero } from "@/components/pages/landing/landing-hero";
import { LanguageStrip } from "@/components/pages/landing/language-strip";
import { LandingFooter, LoopProof } from "@/components/pages/landing/loop-proof";
import { ST } from "@/components/pages/landing/shared";

/** "/" — Stitch warm-editorial landing (alabaster canvas, Playfair + Poppins). */
export function HydrogenLanding() {
  return (
    <div id="top" data-page="landing" className={`relative min-h-screen min-w-0 overflow-x-clip antialiased ${ST.page}`}>
      <LandingNav />
      <main className="min-w-0">
        <LandingHero />
        <LanguageStrip />
        <LoopProof />
      </main>
      <LandingFooter />
    </div>
  );
}
