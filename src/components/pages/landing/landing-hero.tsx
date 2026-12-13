import Link from "next/link";
import { AudioLines, Check, FileText, Languages, MessageCircle, Mic, ShieldCheck } from "lucide-react";
import { ST, focusRing } from "@/components/pages/landing/shared";

const WAVE = [
  { h: "h-4", delay: "0ms" },
  { h: "h-7", delay: "150ms" },
  { h: "h-5", delay: "300ms" },
  { h: "h-8", delay: "450ms" },
  { h: "h-4", delay: "600ms" },
] as const;

/** Stitch warm-editorial split hero: serif headline left, overlapping story cards right. */
export function LandingHero() {
  return (
    <section aria-labelledby="landing-hero-title" className="min-w-0 overflow-x-clip">
      <div className="mx-auto grid min-w-0 max-w-[1280px] grid-cols-1 items-center gap-10 px-4 pb-12 pt-10 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:pt-14">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
          <h1
            id="landing-hero-title"
            className={`${ST.serif} text-[32px] font-semibold leading-[40px] tracking-[-0.25px] text-balance ${ST.ink} md:text-[44px] md:leading-[52px] lg:text-[52px] lg:leading-[60px] lg:tracking-[-0.5px]`}
          >
            A warm daily voice call that guides Papa ji&apos;s recovery — in his language.
          </h1>
          <p className={`max-w-prose text-[18px] leading-[28px] text-pretty ${ST.grey}`}>
            Works on any keypad phone or browser. Switches across 12 languages mid-call, stops instantly on pain, and
            updates Rohit on WhatsApp.
          </p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link href="/app/video-call" data-testid="landing-start" className={`${focusRing()} ${ST.primaryBtn}`}>
              <AudioLines className="size-[22px] shrink-0" aria-hidden />
              Start Live Voice Session
            </Link>
            <Link href="/reports" data-testid="landing-add-report" className={`${focusRing()} ${ST.secondaryBtn}`}>
              <FileText className="size-5 shrink-0 text-[var(--st-terracotta-deep,#B34120)]" aria-hidden />
              Add your parent&apos;s report
            </Link>
            <Link href="/family/whatsapp" className={`${focusRing()} ${ST.secondaryBtn}`}>
              <MessageCircle className="size-5 shrink-0 text-[var(--st-sage,#2E7D5B)]" aria-hidden />
              See Rohit&apos;s WhatsApp Update
            </Link>
          </div>
          <p className={`flex items-start gap-2.5 pt-2 text-[13px] font-medium leading-[18px] tracking-[0.2px] ${ST.grey}`}>
            <ShieldCheck className="size-[18px] shrink-0 text-[var(--st-sage,#2E7D5B)]" aria-hidden />
            <span>Guided by Dr. Neha Mehta, MPT Ortho · Week 3 Knee &amp; Mobility</span>
          </p>
        </div>

        <div id="live-coach" className="flex min-w-0 flex-col gap-5 lg:col-span-5">
          <LiveSessionCard />
          <RohitWhatsAppCard />
        </div>
      </div>
    </section>
  );
}

function LiveSessionCard() {
  return (
    <article
      aria-label="Papa ji's live session"
      className={`${ST.card} ${ST.shadow} relative z-0 flex min-w-0 flex-col gap-5 p-5 sm:p-6`}
    >
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className={`text-[13px] font-medium leading-[18px] tracking-[0.2px] ${ST.grey}`}>Papa ji · Indore</span>
          <h2 className={`text-[17px] font-semibold leading-6 ${ST.ink}`}>Seated Knee Extension · Rep 5 of 8</h2>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--st-terracotta,#D95D39)] bg-[var(--st-terracotta-soft,#FFEDE8)] px-3.5 py-1.5 text-[13px] font-medium leading-[18px] text-[var(--st-terracotta-deep,#B34120)]">
          <Languages className="size-4 shrink-0" aria-hidden />
          <span>
            Switched to{" "}
            <span lang="hi" className={ST.indic}>
              हिन्दी
            </span>
          </span>
        </span>
      </header>

      <div className="flex min-w-0 items-center justify-between gap-4 rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--st-terracotta,#D95D39)] text-[var(--st-ink,#1A1917)]">
            <Mic className="size-5" aria-hidden />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className={`text-[15px] font-semibold leading-5 ${ST.ink}`}>Sahara is listening…</span>
            <span className={`text-[13px] font-medium leading-[18px] ${ST.grey}`}>
              &ldquo;Bahut badhiya Papa ji, dheere se neeche rakhiye.&rdquo;
            </span>
          </div>
        </div>
        <div className="flex h-8 shrink-0 items-center gap-1" role="img" aria-label="Voice waveform">
          {WAVE.map((bar, i) => (
            <span
              key={i}
              className={`st-wave-bar w-1 rounded-full bg-[var(--st-terracotta,#D95D39)] ${bar.h}`}
              style={{ animationDelay: bar.delay }}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <span className={`${ST.mono} inline-flex items-center gap-1.5 text-[14px] font-medium leading-5 text-[var(--st-sage,#2E7D5B)]`}>
          <span className="size-2 rounded-full bg-[var(--st-sage,#2E7D5B)]" aria-hidden />
          Steady pace · Safe angle
        </span>
        <span className={`${ST.mono} text-[14px] font-medium leading-5 ${ST.grey}`}>7:18 AM</span>
      </div>
    </article>
  );
}

function RohitWhatsAppCard() {
  return (
    <article
      id="family-updates"
      aria-label="Rohit's WhatsApp update"
      className={`${ST.card} ${ST.shadow} relative z-10 flex min-w-0 flex-col gap-3 p-5 lg:-mt-2 lg:ml-8`}
    >
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--st-sage,#2E7D5B)] text-white">
            <MessageCircle className="size-4" aria-hidden />
          </span>
          <span className={`min-w-0 text-[15px] font-semibold leading-5 ${ST.ink}`}>
            WhatsApp · Rohit Prasad (Bengaluru)
          </span>
        </div>
        <span
          role="status"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--st-sage,#2E7D5B)] bg-[var(--st-card,#FFFFFF)] px-3 py-1 text-[13px] font-semibold leading-[18px] text-[var(--st-sage,#2E7D5B)]"
        >
          <Check className="size-3.5" aria-hidden />
          8/8 Done
        </span>
      </header>
      <p className={`text-[15px] leading-6 ${ST.ink}`}>
        &ldquo;Papa ji completed 8/8 reps today in Hindi &amp; Tamil. Zero pain, steady pace.&rdquo;
      </p>
    </article>
  );
}
