"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Mic, Phone, ShieldCheck } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { PageTransition, Reveal, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { V4_MEDIA } from "@/v4/contracts";
import { focusRing } from "@/components/pages/landing/shared";

const delays = ["0.1s", "0.3s", "0.2s", "0.5s", "0.4s", "0.6s", "0.2s", "0.7s"] as const;

export function LandingHero() {
  const reduced = useReducedMotion();
  const { heroVeranda, heroMotion } = V4_MEDIA;

  return (
    <section className="min-w-0 overflow-x-clip px-4 pb-16 pt-10 sm:px-6 md:pb-24 md:pt-16">
      <div className="mx-auto max-w-[1240px]">
        <PageTransition>
          <div className="grid min-w-0 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <StaggerList className="min-w-0 lg:col-span-6">
              <StaggerItem>
                <p className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-pill border border-rule/60 bg-paper-2 px-3 py-1.5 text-caption font-medium text-ink-2">
                  <span className="size-2 shrink-0 rounded-full bg-terracotta" aria-hidden />
                  Papa ji · 72 · Indore · lives alone after knee surgery
                </p>
              </StaggerItem>
              <StaggerItem>
                <h1 className="mt-6 font-display text-display font-semibold tracking-[-0.02em] text-ink text-balance">
                  Papa ji exercises safely at home. Rohit stops worrying.
                </h1>
              </StaggerItem>
              <StaggerItem>
                <p className="mt-6 max-w-xl text-lead text-ink-2">
                  Sahara coaches Dr. Neha Mehta&apos;s knee routine by voice and camera, stops the instant he says
                  &ldquo;Ruko&rdquo;, and sends his son in Bengaluru a WhatsApp summary. On any phone — even a keypad
                  phone — or a browser, in any Indian language.
                </p>
              </StaggerItem>
              <StaggerItem>
                <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Link
                    href="/app/video-call"
                    data-testid="landing-start"
                    className={`${focusRing()} group inline-flex min-h-14 max-w-full items-center gap-3 rounded-btn bg-terracotta px-7 py-3 text-[1.125rem] font-bold text-sheet shadow-warm hover:bg-terracotta-dark`}
                  >
                    <Mic className="size-6 shrink-0" aria-hidden />
                    Start Papa ji&apos;s session
                    <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                  <Link
                    href="/login"
                    className={`${focusRing()} inline-flex min-h-11 items-center px-1 text-body font-semibold text-ink-2 underline-offset-4 hover:text-ink hover:underline`}
                  >
                    Family sign in
                  </Link>
                </div>
              </StaggerItem>
              <StaggerItem>
                <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-caption font-medium text-ink-3">
                  <li className="flex items-center gap-1.5">
                    <Phone className="size-4 shrink-0 text-neem" aria-hidden />
                    Any phone or browser
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 shrink-0 text-neem" aria-hidden />
                    11 Indian languages + English
                  </li>
                  <li className="flex items-center gap-1.5">
                    <ShieldCheck className="size-4 shrink-0 text-neem" aria-hidden />
                    Stops in under 300 ms
                  </li>
                </ul>
              </StaggerItem>
            </StaggerList>

            <Reveal className="relative min-w-0 lg:col-span-6">
              <div className="relative mx-auto min-w-0 max-w-full overflow-hidden rounded-card border border-rule/30 shadow-warm lg:h-[min(600px,70vh)]">
                <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-tr from-dhoop-100/20 to-transparent mix-blend-overlay" aria-hidden />
                {!reduced ? (
                  <video
                    className="anim-ken-burns h-full min-h-[280px] w-full object-cover sm:min-h-[360px]"
                    autoPlay
                    muted
                    loop
                    playsInline
                    poster={heroMotion.poster}
                    aria-label={heroMotion.alt}
                  >
                    <source src={heroMotion.src} type="video/mp4" />
                  </video>
                ) : (
                  <Image
                    src={heroVeranda.src}
                    alt={heroVeranda.alt}
                    width={heroVeranda.w}
                    height={heroVeranda.h}
                    className="h-full min-h-[280px] w-full object-cover sm:min-h-[360px]"
                    priority
                    sizes="(max-width: 1024px) 100vw, 580px"
                  />
                )}

                <div className="absolute inset-x-3 top-6 z-20 min-w-0 md:inset-x-auto md:left-6 md:right-6 md:max-w-[380px]">
                  <FloatCard className="anim-checkin-float rounded-card border border-rule/50 bg-sheet/95 p-4 shadow-warm backdrop-blur-md">
                    <div className="flex items-center gap-3">
                      <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-terracotta-50 text-terracotta">
                        <span className="anim-call-ring pointer-events-none absolute inset-0 rounded-full border-2 border-terracotta" aria-hidden />
                        <Phone className="relative size-5" aria-hidden />
                      </span>
                      <p className="font-mono text-caption font-medium text-terracotta">Calling Papa ji · 7:15 AM</p>
                    </div>
                    <div className="mt-4 rounded-tile border border-rule/30 bg-paper-2/50 p-4">
                      <HeroWaveBars reduced={!!reduced} />
                      <p className="mt-3 text-body font-medium leading-tight text-ink">
                        &ldquo;Namaste Papa ji, aaj ghutne kaise hain?&rdquo;
                      </p>
                      <p className="font-devanagari mt-1 text-caption text-ink-3" lang="hi">
                        नमस्ते पापा जी, आज घुटने कैसे हैं?
                      </p>
                    </div>
                  </FloatCard>
                </div>

                <FloatCard className="anim-checkin-float absolute bottom-6 left-3 z-20 max-w-[calc(100%-1.5rem)] rounded-pill border border-rule/50 bg-sheet/95 px-4 py-3 shadow-warm backdrop-blur-md [animation-delay:1s]">
                  <div className="flex min-w-0 items-center gap-3">
                    <RepMiniRing />
                    <div className="min-w-0">
                      <p className="font-mono text-caption font-medium text-ink-2">Rep 6 of 10</p>
                      <p className="truncate text-caption text-ink-3">Seated knee lift</p>
                    </div>
                  </div>
                </FloatCard>

                <FloatCard className="anim-checkin-float absolute right-2 top-28 z-20 max-w-[min(100%,18rem)] rounded-tile border border-rule/50 bg-sheet/95 px-3 py-2.5 shadow-warm backdrop-blur-md sm:right-4 md:top-32 [animation-delay:2s]">
                  <p className="text-caption font-medium text-ink">
                    <span className="inline-flex size-6 items-center justify-center rounded-full bg-wa-header text-[10px] text-white" aria-hidden>
                      WA
                    </span>{" "}
                    Rohit: <span className="font-normal text-ink-2">Thank you Sahara</span>
                  </p>
                </FloatCard>
              </div>
            </Reveal>
          </div>
        </PageTransition>
      </div>
    </section>
  );
}

function FloatCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}

function HeroWaveBars({ reduced }: { reduced: boolean }) {
  return (
    <div className="flex h-8 items-end gap-1" role="img" aria-label="Sahara speaking">
      {delays.map((delay, i) => (
        <span
          key={i}
          className={`w-1.5 rounded-full bg-terracotta ${reduced ? "" : "anim-wave-bar"}`}
          style={{
            height: `${30 + (i % 5) * 12}%`,
            animationDelay: delay,
            transformOrigin: "bottom",
          }}
        />
      ))}
    </div>
  );
}

function RepMiniRing() {
  return (
    <svg className="size-8 shrink-0 -rotate-90" viewBox="0 0 36 36" aria-hidden>
      <path
        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        fill="none"
        stroke="#EFE6D6"
        strokeWidth="4"
      />
      <path
        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        fill="none"
        stroke="#2E8A5E"
        strokeWidth="4"
        strokeDasharray="100, 100"
        strokeDashoffset="40"
      />
    </svg>
  );
}