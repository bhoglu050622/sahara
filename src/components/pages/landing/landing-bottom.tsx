"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Ear, Hand, HeartPulse, LockKeyhole, PersonStanding, Quote, Subtitles } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { Reveal } from "@/components/ui/motion-primitives";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { VoiceWaveform } from "@/components/hydrogen/voice-waveform";
import { V4_MEDIA } from "@/v4/contracts";
import { focusRing } from "@/components/pages/landing/shared";

export function VideoCompanionBand() {
  const reduced = useReducedMotion();
  return (
    <section id="video-companion" className="relative overflow-x-clip bg-stage-bg px-4 py-20 text-stage-text sm:px-6 md:py-32">
      {!reduced ? (
        <div
          className="pointer-events-none absolute -top-40 left-1/3 size-[min(700px,90vw)] rounded-full bg-terracotta/20 blur-[120px] anim-light-sweep"
          aria-hidden
        />
      ) : null}
      <div className="relative mx-auto grid max-w-[1240px] min-w-0 grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <p className="font-mono text-caption uppercase tracking-[0.2em] text-dhoop">Video Companion</p>
          <h2 className="mt-4 font-display text-h2 font-semibold tracking-[-0.02em] text-balance">
            When he wants to see a face, Sahara turns on video.
          </h2>
          <ul className="mt-8 space-y-5 text-body text-stage-text-2">
            <li className="flex gap-4">
              <PersonStanding className="size-7 shrink-0 text-dhoop" aria-hidden />
              <span>
                <strong className="text-stage-text">Reps counted on the phone.</strong> Pose tracking runs on the device — nothing
                leaves the phone.
              </span>
            </li>
            <li className="flex gap-4">
              <Subtitles className="size-7 shrink-0 text-dhoop" aria-hidden />
              <span>
                <strong className="text-stage-text">Captions in his language.</strong> Every word on screen, large and clear.
              </span>
            </li>
            <li className="flex gap-4">
              <Hand className="size-7 shrink-0 text-dhoop" aria-hidden />
              <span>
                <strong className="text-stage-text">A Stop button he can&apos;t miss.</strong> The biggest thing on the screen, always.
              </span>
            </li>
          </ul>
        </Reveal>
        <Reveal className="min-w-0 lg:col-span-7">
          <VideoStageMock reduced={!!reduced} />
        </Reveal>
      </div>
    </section>
  );
}

function VideoStageMock({ reduced }: { reduced: boolean }) {
  return (
    <div className="rounded-card border border-stage-line bg-stage-surface p-4 shadow-2xl sm:p-5">
      <div className="relative aspect-[16/10] overflow-hidden rounded-tile">
        <Image
          src="/v4-media/companion-poster.jpg"
          alt="Sahara video companion on a live call"
          fill
          className={`object-cover ${reduced ? "" : "anim-ken-burns"}`}
          sizes="(max-width: 1024px) 100vw, 640px"
        />
        <div className="absolute left-3 top-3 flex items-center gap-2 rounded-pill bg-stage-bg/70 px-3 py-1.5 font-mono text-caption backdrop-blur">
          <span className="size-2 rounded-full bg-neem animate-pulse" aria-hidden />
          Live · 06:42
        </div>
        <div className="absolute right-3 top-3 aspect-[3/4] w-[min(38%,150px)] overflow-hidden rounded-tile border-2 border-stage-text/30">
          <Image
            src={V4_MEDIA.mobility.src}
            alt="Papa ji self view during video exercises"
            fill
            className="object-cover"
            sizes="150px"
          />
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-stage-bg via-stage-bg/80 to-transparent p-5 pt-14">
          <VoiceWaveform className="mb-3 h-6" label="Sahara speaking on video" />
          <p className="text-title font-bold">Bahut badiya Papa ji! Ab dono haath dheere se upar…</p>
          <p className="font-devanagari mt-1 text-body text-stage-text-2" lang="hi">
            बहुत बढ़िया पापा जी! अब दोनों हाथ धीरे से ऊपर…
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-4 px-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden>
            <circle cx="32" cy="32" r="27" fill="none" stroke="#3A332A" strokeWidth="6" />
            <circle
              cx="32"
              cy="32"
              r="27"
              fill="none"
              stroke="#E0AE3A"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="169.6"
              strokeDashoffset="50.88"
              transform="rotate(-90 32 32)"
            />
            <text x="32" y="38" textAnchor="middle" className="fill-stage-text font-mono text-[17px]">
              7
            </text>
          </svg>
          <div>
            <p className="text-body font-bold">Seated arm raise</p>
            <p className="font-mono text-caption text-stage-text-2">7 of 10 · Set 2</p>
          </div>
        </div>
        <a
          href="#safety"
          className={`${focusRing()} relative inline-flex min-h-[88px] w-full min-w-0 items-center justify-center gap-2 rounded-tile bg-laal px-6 text-title font-bold text-sheet sm:w-auto sm:min-w-[12rem]`}
        >
          <span className="anim-safety-ring pointer-events-none absolute inset-0 rounded-tile border-2 border-laal" aria-hidden />
          <Hand className="size-7" aria-hidden />
          Stop · 9
        </a>
      </div>
    </div>
  );
}

const TRUST_CARDS = [
  {
    Icon: HeartPulse,
    title: "Designed with physiotherapists",
    body: "Every movement comes from Dr. Neha Mehta's programs, paced for recovery at home.",
    tone: "text-neem",
  },
  {
    Icon: Ear,
    title: "Hears the words that matter",
    body: "Chest pain, dizziness, a fall — Sahara stops at once and alerts Rohit with Papa ji's own words.",
    tone: "text-laal",
  },
  {
    Icon: LockKeyhole,
    title: "Private by design",
    body: "Pose tracking runs on the device. Family sees summaries, never raw video.",
    tone: "text-terracotta",
  },
  {
    Icon: Hand,
    title: "A companion, not a doctor",
    body: "Sahara encourages and listens. For anything medical, it points to the doctor or 112.",
    tone: "text-dhoop",
  },
] as const;

export function TrustSafetySection() {
  return (
    <section id="safety" className="px-4 py-20 sm:px-6 md:py-32">
      <div className="mx-auto max-w-[1240px] min-w-0">
        <Reveal className="mb-12 max-w-2xl md:mb-16">
          <p className="mb-4 font-mono text-caption uppercase tracking-[0.2em] text-terracotta">Trust & safety</p>
          <h2 className="font-display text-h2 font-semibold tracking-[-0.02em] text-balance">Gentle by design. Careful by default.</h2>
        </Reveal>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {TRUST_CARDS.map(({ Icon, title, body, tone }) => (
            <Reveal key={title}>
              <article className="h-full rounded-card border border-rule bg-sheet p-6 transition-transform hover:-translate-y-0.5">
                <Icon className={`size-9 ${tone}`} aria-hidden />
                <h3 className="mt-4 font-display text-title font-semibold">{title}</h3>
                <p className="mt-2 text-body text-ink-2">{body}</p>
              </article>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-10 overflow-hidden rounded-card border border-rule bg-sheet shadow-warm md:mt-14">
          <figure className="grid md:grid-cols-12">
            <Image
              src={V4_MEDIA.physio.src}
              alt={V4_MEDIA.physio.alt}
              width={V4_MEDIA.physio.w}
              height={V4_MEDIA.physio.h}
              className="min-h-[220px] w-full object-cover md:col-span-4 md:min-h-[280px]"
            />
            <blockquote className="flex flex-col justify-center p-8 md:col-span-8 md:p-12">
              <Quote className="size-10 text-terracotta" aria-hidden />
              <p className="mt-4 font-display text-h3 leading-snug">
                &ldquo;Consistency heals knees. Sahara makes the routine feel like a friend calling.&rdquo;
              </p>
              <figcaption className="mt-6 text-body text-ink-2">
                <strong className="text-ink">Dr. Neha Mehta</strong> · Physiotherapist, Sahara care programs
              </figcaption>
            </blockquote>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

export function ClosingCta() {
  const reduced = useReducedMotion();
  return (
    <section id="families" className="px-4 pb-20 sm:px-6">
      <Reveal className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[2rem] bg-terracotta-50 px-6 py-16 text-center sm:px-10 sm:py-24">
        {!reduced ? (
          <div
            className="pointer-events-none absolute -bottom-64 left-1/2 size-[min(900px,120vw)] -translate-x-1/2 rounded-full bg-dhoop/50 blur-[90px] anim-light-sweep"
            aria-hidden
          />
        ) : null}
        <div className="relative">
          <p className="font-mono text-caption uppercase tracking-[0.2em] text-terracotta-dark">Starts tomorrow morning</p>
          <h2 className="mx-auto mt-4 max-w-3xl font-display text-h1 font-semibold tracking-[-0.02em] text-balance">
            Tomorrow at 7:15, someone calls Papa ji.
          </h2>
          <p className="font-devanagari mt-4 text-lead text-ink-2">सहारा, so no one recovers alone.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/app/video-call"
              className={`${focusRing()} group inline-flex min-h-11 items-center gap-2 rounded-btn bg-terracotta px-8 py-3 text-body font-bold text-sheet hover:bg-terracotta-dark`}
            >
              Start Papa ji&apos;s session
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <Link
              href="/signup"
              className={`${focusRing()} inline-flex min-h-11 items-center rounded-btn border border-ink/20 bg-sheet px-8 py-3 text-body font-bold text-ink hover:bg-ink/5`}
            >
              Set up for your family
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function LandingSiteFooter() {
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-4">
          <SaharaBrandMark href="#top" />
          <p className="font-devanagari mt-4 text-body text-ink-2">सहारा, so no one recovers alone.</p>
        </div>
        <FooterCol
          title="Product"
          links={[
            { href: "#how-it-works", label: "How it works" },
            { href: "#video-companion", label: "Video Companion" },
            { href: "#features", label: "Languages" },
          ]}
        />
        <FooterCol
          title="Families"
          links={[
            { href: "/family", label: "Family dashboard" },
            { href: "#features", label: "WhatsApp updates" },
            { href: "#physio", label: "Physio programs" },
          ]}
        />
        <FooterCol
          title="Safety"
          links={[
            { href: "#safety", label: "Key 9 & Ruko" },
            { href: "#safety", label: "Privacy" },
            { href: "#physio", label: "Clinical approach" },
          ]}
        />
        <FooterCol
          title="Company"
          links={[
            { href: "#top", label: "About" },
            { href: "mailto:hello@sahara.care", label: "Contact" },
            { href: "#top", label: "Careers" },
          ]}
        />
      </div>
      <p className="mx-auto max-w-[1240px] border-t border-rule px-4 py-6 text-caption text-ink-3 sm:px-6">
        Exercise companion, not a doctor · डॉक्टर नहीं. In an emergency, call 112. © 2026 Sahara.
      </p>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div className="md:col-span-2">
      <p className="text-body font-bold">{title}</p>
      <ul className="mt-3 space-y-2">
        {links.map((l) => (
          <li key={l.label}>
            <Link
              href={l.href}
              className={`${focusRing()} inline-flex min-h-11 items-center text-body text-ink-2 hover:text-ink`}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}