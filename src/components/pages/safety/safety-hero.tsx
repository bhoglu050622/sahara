import Link from "next/link";
import { ArrowLeft, Hand, ShieldCheck } from "lucide-react";
import { ST } from "@/components/pages/landing/shared";
import { safetyFocusRing } from "@/components/pages/safety/safety-shared";

/** Stitch safety hero — centred editorial headline over the three architecture cards. */
export function SafetyHero() {
  return (
    <section aria-labelledby="safety-hero-title" className="px-4 pb-10 pt-10 sm:px-8 md:pt-14">
      <div className="mx-auto flex max-w-[880px] min-w-0 flex-col items-center gap-5 text-center">
        <span
          role="status"
          className="inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--st-sage,#2E7D5B)] bg-[var(--st-card,#FFFFFF)] px-4 py-1.5 text-[13px] font-medium leading-[18px] tracking-[0.2px] text-[var(--st-sage,#2E7D5B)]"
        >
          <ShieldCheck className="size-4 shrink-0" aria-hidden />
          <span>Clinical safety architecture · Guided by Dr. Neha Mehta, MPT Ortho</span>
        </span>
        <h1
          id="safety-hero-title"
          className={`${ST.serif} text-[32px] font-semibold leading-[40px] tracking-[-0.25px] text-balance ${ST.ink} md:text-[52px] md:leading-[60px] md:tracking-[-0.5px]`}
        >
          Safety that never waits on AI.
        </h1>
        <p className={`max-w-2xl text-[18px] leading-[28px] text-pretty ${ST.grey}`}>
          Built for Papa ji in Indore and elders across India: deterministic pain stops, any-keypad-phone compatibility,
          and zero stored video.
        </p>
        <p className={`font-devanagari text-[17px] leading-7 ${ST.grey}`} lang="hi">
          सुरक्षित हरकत, कभी डॉक्टरी सलाह नहीं
        </p>
        <p className="inline-flex min-h-11 items-center rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-stone,#F2ECE3)] px-4 text-[15px] font-semibold text-[var(--st-ink,#1A1917)]">
          Exercise companion, not a doctor
        </p>
        <div className="flex flex-col items-stretch gap-3 pt-1 sm:flex-row sm:items-center">
          <Link
            href="/app/video-call"
            className={`${safetyFocusRing()} inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-[var(--st-crimson,#C62828)] px-7 text-[15px] font-semibold text-white hover:bg-[#a32020]`}
          >
            <Hand className="size-5 shrink-0" aria-hidden />
            Try STOP / PAIN · 9 in a session
          </Link>
          <Link
            href="/"
            className={`${safetyFocusRing()} inline-flex min-h-14 items-center justify-center gap-1.5 rounded-full px-5 text-[15px] font-semibold ${ST.grey} hover:text-[var(--st-ink,#1A1917)]`}
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
