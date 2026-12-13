"use client";

import Link from "next/link";
import { ArrowRight, Hand, MessageCircle, Mic, type LucideIcon } from "lucide-react";
import { Reveal, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { focusRing } from "@/components/pages/landing/shared";
import { LANGUAGES } from "@/v4/live/languages";

type LoopStep = { icon: LucideIcon; tone: string; title: string; body: string; proof: string };

const STEPS: readonly LoopStep[] = [
  {
    icon: Mic,
    tone: "bg-terracotta-50 text-terracotta",
    title: "Voice + camera coach",
    body: "Sahara talks Papa ji through Dr. Neha Mehta's Week 3 Knee & Mobility plan. The phone camera counts every rep on the device.",
    proof: "“Shabaash! Rep 6 of 8 — sit a little taller.”",
  },
  {
    icon: Hand,
    tone: "bg-laal-50 text-laal",
    title: "Instant Stop / Pain",
    body: "Tap STOP, press 9 on any keypad, or just say “Ruko”. Sahara goes silent in under 300 ms and checks in calmly.",
    proof: "STOP / PAIN · 9",
  },
  {
    icon: MessageCircle,
    tone: "bg-neem-50 text-neem",
    title: "Family WhatsApp summary",
    body: "Rohit in Bengaluru gets a short note after every session — and an alert the moment anything feels wrong.",
    proof: "“Papa ji did 8/8 arm raises. Knee: a little sore.”",
  },
];

/** The loop in three steps + the 12 languages Papa ji can speak, in their own scripts. */
export function LoopProof() {
  return (
    <section id="the-loop" className="scroll-mt-24 border-y border-rule bg-paper-2 px-4 py-14 sm:px-6 md:py-20">
      <div className="mx-auto min-w-0 max-w-[1240px]">
        <Reveal>
          <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-3">How one session works</p>
          <h2 className="mt-3 max-w-3xl font-display text-h1 font-semibold tracking-[-0.02em] text-ink text-balance">
            Coach. Stop instantly. Tell Rohit.
          </h2>
        </Reveal>

        <StaggerList className="mt-8 grid min-w-0 gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <StaggerItem key={step.title} className="min-w-0">
              <article className="flex h-full min-w-0 flex-col rounded-card border border-rule bg-sheet p-6 shadow-warm">
                <div className="flex items-center gap-3">
                  <span className={`flex size-12 shrink-0 items-center justify-center rounded-full ${step.tone}`}>
                    <step.icon className="size-6" aria-hidden />
                  </span>
                  <span className="font-mono text-caption font-medium text-ink-3">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 font-display text-title font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-body text-ink-2">{step.body}</p>
                <p className="mt-auto pt-4 text-caption font-semibold text-ink">{step.proof}</p>
              </article>
            </StaggerItem>
          ))}
        </StaggerList>

        <Reveal className="mt-10 min-w-0">
          <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-3">
            Speaks and understands — switch any time mid-session
          </p>
          <ul className="mt-3 flex min-w-0 flex-wrap gap-2" aria-label="Supported languages">
            <li className="rounded-pill border border-terracotta bg-terracotta px-4 py-2 text-body font-semibold text-sheet">
              Auto-detect
            </li>
            {LANGUAGES.map((l) => (
              <li
                key={l.code}
                lang={l.code}
                title={l.english}
                className="rounded-pill border border-rule bg-sheet px-4 py-2 text-body font-semibold text-ink"
              >
                {l.native}
              </li>
            ))}
          </ul>
          <Link
            href="/app/video-call"
            className={`${focusRing()} group mt-8 inline-flex min-h-11 items-center gap-2 rounded-btn bg-terracotta px-6 py-3 text-body font-bold text-sheet hover:bg-terracotta-dark`}
          >
            Try it now — just speak
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
