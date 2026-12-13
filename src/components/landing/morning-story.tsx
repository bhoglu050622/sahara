"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { CountUp, Reveal } from "@/components/ui/motion-primitives";
import { V4_MEDIA } from "@/v4/contracts";

const STEPS = [
  { title: "The phone rings" },
  { title: "Ten gentle minutes" },
  { title: "Rohit breathes easy" },
] as const;

const HINDI_COUNT = ["एक…", "एक… दो…", "एक… दो… तीन…", "चार…", "पाँच…", "छह…"] as const;

export function MorningStory() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const nodes = document.querySelectorAll("[data-story-step]");
    if (!nodes.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const step = Number((e.target as HTMLElement).dataset.storyStep);
            if (!Number.isNaN(step)) setActive(step);
          }
        });
      },
      { threshold: 0.55 },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  const progressPct = ((active + 1) / STEPS.length) * 100;

  return (
    <section id="how-it-works" className="relative z-10 min-w-0 px-4 py-20 sm:px-6 md:py-32">
      <div className="mx-auto max-w-[1240px]">
        <Reveal className="mb-14 max-w-2xl md:mb-20">
          <p className="mb-4 font-mono text-caption uppercase tracking-[0.2em] text-terracotta">How a Sahara morning goes</p>
          <h2 className="font-display text-h1 font-semibold tracking-[-0.02em] text-balance">The morning, in three moments.</h2>
          <p className="mt-5 text-lead text-ink-2">
            No app to open. No password to remember. Just a phone that rings at the same time every day, and a voice that
            knows his name.
          </p>
        </Reveal>

        <div className="grid min-w-0 grid-cols-12 gap-8 lg:gap-10">
          <aside className="col-span-12 hidden lg:col-span-3 lg:block">
            <div className="sticky top-32 flex gap-5">
              <span className="relative h-[260px] w-0.5 rounded-full bg-rule">
                <span
                  className="absolute left-0 top-0 w-full rounded-full bg-terracotta transition-[height] duration-300"
                  style={{ height: `${progressPct}%` }}
                />
              </span>
              <ol className="space-y-14 font-mono text-caption">
                {STEPS.map((step, i) => (
                  <li key={step.title} className={i === active ? "text-terracotta" : "text-ink-3"}>
                    <span className="block font-display text-title">{String(i + 1).padStart(2, "0")}</span>
                    {step.title}
                  </li>
                ))}
              </ol>
            </div>
          </aside>

          <div className="col-span-12 space-y-20 lg:col-span-9 lg:space-y-28">
            <StoryStepOne />
            <StoryStepTwo />
            <StoryStepThree />
          </div>
        </div>
      </div>
    </section>
  );
}

function StoryStepOne() {
  const reduced = useReducedMotion();
  return (
    <article data-story-step={0} className="grid min-w-0 items-center gap-8 md:grid-cols-2 md:gap-12">
      <Reveal>
        <div className="relative aspect-[4/5] overflow-hidden rounded-card border border-rule shadow-warm">
          <Image
            src={V4_MEDIA.heroVeranda.src}
            alt="Papa ji on the veranda as Sahara calls at 7:15 AM"
            fill
            className={`object-cover ${reduced ? "" : "anim-ken-burns"}`}
            sizes="(max-width: 768px) 100vw, 420px"
          />
          <div className="absolute left-4 top-4 flex items-center gap-2 rounded-pill border border-rule/40 bg-sheet/90 px-4 py-2 shadow-warm-sm backdrop-blur">
            <span className="relative flex size-2.5">
              {!reduced ? <span className="anim-call-ring absolute inset-0 rounded-full bg-neem/40" aria-hidden /> : null}
              <span className="relative size-2.5 rounded-full bg-neem" />
            </span>
            <span className="font-mono text-[13px]">Incoming · Sahara</span>
          </div>
        </div>
      </Reveal>
      <Reveal>
        <p className="font-mono text-[clamp(2.5rem,8vw,4rem)] leading-none text-terracotta">
          7:15
          <span className="ml-2 text-title text-ink-3">AM</span>
        </p>
        <h3 className="mt-6 font-display text-h3 font-semibold leading-tight">The phone rings — his own phone.</h3>
        <p className="mt-4 text-body leading-relaxed text-ink-2">
          A basic keypad phone is enough. Sahara speaks his language, greets him by name and asks about his knee before
          anything else.
        </p>
        <div className="mt-6 rounded-card border border-rule bg-sheet p-5">
          <p className="text-body">
            &ldquo;Namaste Papa ji, main Sahara bol rahi hoon. Aaj dard kaisa hai?&rdquo;
          </p>
          <p className="font-devanagari mt-1 text-caption text-ink-3" lang="hi">
            नमस्ते पापा जी, मैं सहारा बोल रही हूँ। आज दर्द कैसा है?
          </p>
        </div>
      </Reveal>
    </article>
  );
}

function StoryStepTwo() {
  const reduced = useReducedMotion();
  const [hindi, setHindi] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setHindi((n) => (n + 1) % HINDI_COUNT.length), 1300);
    return () => window.clearInterval(id);
  }, [reduced]);

  return (
    <article data-story-step={1} className="grid min-w-0 items-center gap-8 md:grid-cols-2 md:gap-12">
      <Reveal className="order-2 md:order-1">
        <p className="font-mono text-[clamp(2.5rem,8vw,4rem)] leading-none text-neem">
          10
          <span className="ml-2 text-title text-ink-3">min</span>
        </p>
        <h3 className="mt-6 font-display text-h3 font-semibold leading-tight">Ten gentle minutes, counted out loud.</h3>
        <p className="mt-4 text-body leading-relaxed text-ink-2">
          Four chair-safe movements from Dr. Neha Mehta&apos;s program. If the pain is high, Sahara switches to a softer
          routine on its own.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <div className="rounded-card border border-rule bg-sheet px-6 py-4">
            <p className="font-mono text-caption text-ink-3">REP</p>
            <p className="font-display text-[2.75rem] leading-none">
              <CountUp value={6} />
              <span className="text-title text-ink-3"> / 10</span>
            </p>
          </div>
          <p className="font-devanagari text-title text-terracotta" lang="hi" aria-live="polite">
            {HINDI_COUNT[hindi]}
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <span className="inline-flex min-h-11 items-center rounded-pill border border-neem/30 bg-neem-50 px-4 text-body font-bold text-neem-700">
            kam · कम
          </span>
          <span className="inline-flex min-h-11 items-center rounded-pill border border-dhoop/40 bg-dhoop-100 px-4 text-body text-[#8a6410]">
            thoda · थोड़ा
          </span>
          <span className="inline-flex min-h-11 items-center rounded-pill border border-rule bg-paper-2 px-4 text-body text-ink-2">
            bahut · बहुत
          </span>
        </div>
      </Reveal>
      <Reveal className="order-1 md:order-2">
        <MobilityStoryCard reduced={!!reduced} />
      </Reveal>
    </article>
  );
}

function MobilityStoryCard({ reduced }: { reduced: boolean }) {
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-card border border-rule shadow-warm">
      <Image
        src={V4_MEDIA.mobility.src}
        alt={V4_MEDIA.mobility.alt}
        fill
        className={`object-cover ${reduced ? "" : "anim-ken-burns"}`}
        sizes="(max-width: 768px) 100vw, 420px"
      />
      <div className="absolute inset-x-4 bottom-4 flex items-center gap-4 rounded-card border border-rule/40 bg-sheet/90 p-4 shadow-warm backdrop-blur">
        <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden>
          <circle cx="26" cy="26" r="22" fill="none" stroke="#DCCFBB" strokeWidth="5" />
          <circle
            cx="26"
            cy="26"
            r="22"
            fill="none"
            stroke="#2E8A5E"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="138.2"
            strokeDashoffset="55.28"
            transform="rotate(-90 26 26)"
          />
        </svg>
        <div className="min-w-0">
          <p className="text-body font-bold">Seated knee lift</p>
          <p className="font-mono text-caption text-ink-3">Movement 2 of 4 · Week 3</p>
        </div>
      </div>
    </div>
  );
}

function StoryStepThree() {
  return (
    <article data-story-step={2} className="grid min-w-0 items-center gap-8 md:grid-cols-2 md:gap-12">
      <Reveal>
        <RohitStoryImage />
      </Reveal>
      <Reveal>
        <p className="font-mono text-[clamp(2.5rem,8vw,4rem)] leading-none text-dhoop">
          7:26
          <span className="ml-2 text-title text-ink-3">AM</span>
        </p>
        <h3 className="mt-6 font-display text-h3 font-semibold leading-tight">Rohit breathes easy, 1,400 km away.</h3>
        <p className="mt-4 text-body leading-relaxed text-ink-2">
          A short WhatsApp lands on his phone in Bengaluru — what Papa ji did, how the knee felt before and after, and
          anything worth a call tonight.
        </p>
      </Reveal>
    </article>
  );
}

function RohitStoryImage() {
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-card border border-rule shadow-warm">
      <Image
        src={V4_MEDIA.rohit.src}
        alt={V4_MEDIA.rohit.alt}
        fill
        className="object-cover anim-ken-burns"
        sizes="(max-width: 768px) 100vw, 420px"
      />
      <div className="absolute right-3 top-4 max-w-[85%] rounded-card rounded-tr-sm border border-rule/20 bg-wa-out p-4 shadow-warm anim-msg">
        <p className="text-caption text-[#111b21]">Papa ji finished all 4 movements today. Knee pain: thoda → kam.</p>
        <p className="mt-1 text-right font-mono text-[12px] text-[#667781]">
          7:26 AM <span className="text-wa-tick">✓✓</span>
        </p>
      </div>
    </div>
  );
}