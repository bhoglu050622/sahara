"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { CountUp, PressSpring, Reveal } from "@/components/ui/motion-primitives";
import { GREETINGS } from "@/components/hydrogen/greetings";
import { V4_MEDIA } from "@/v4/contracts";
import { focusRing } from "@/components/pages/landing/shared";

const WA_MESSAGES = [
  { dir: "in" as const, text: "Papa ji finished all 4 movements today. Knee pain: thoda → kam.", time: "7:26 AM" },
  { dir: "in" as const, text: 'He said: "Aaj ghutna halka lag raha hai."', time: "7:26 AM" },
  { dir: "out" as const, text: "Wah! Main shaam ko call karunga", time: "7:41 AM" },
];

export function LandingBento() {
  return (
    <section id="features" className="bg-paper-2/60 px-4 py-20 sm:px-6 md:py-32">
      <div className="mx-auto max-w-[1240px] min-w-0">
        <Reveal className="mb-10 flex flex-col gap-4 md:mb-14 md:flex-row md:items-end md:justify-between">
          <h2 className="max-w-2xl font-display text-h2 font-semibold tracking-[-0.02em] text-balance">
            Everything that happens around one phone call.
          </h2>
          <p className="max-w-sm text-body text-ink-2">
            Voice, video, safety and family — designed together, so none of it feels like technology to Papa ji.
          </p>
        </Reveal>
        <div className="grid auto-rows-[minmax(220px,auto)] grid-cols-12 gap-4 md:gap-6">
          <LanguageBento />
          <VideoBento />
          <WhatsAppBento />
          <SafetyBento />
          <PhysioBento />
          <StatsBento />
        </div>
      </div>
    </section>
  );
}

function BentoShell({ className, children }: { className?: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const onMove = useCallback(
    (e: MouseEvent) => {
      if (reduced || !ref.current) return;
      const r = ref.current.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      ref.current.style.transform = `perspective(900px) rotateY(${x * 4}deg) rotateX(${-y * 4}deg) translateY(-3px)`;
    },
    [reduced],
  );

  const onLeave = useCallback(() => {
    if (ref.current) ref.current.style.transform = "";
  }, []);

  return (
    <Reveal>
      <div
        ref={ref}
        className={`transition-transform duration-300 ${className ?? ""}`}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        {children}
      </div>
    </Reveal>
  );
}

function LanguageBento() {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const g = GREETINGS[index] ?? GREETINGS[0];

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % GREETINGS.length), 2400);
    return () => window.clearInterval(id);
  }, [reduced]);

  return (
    <BentoShell className="relative col-span-12 row-span-2 overflow-hidden rounded-card border border-rule bg-sheet p-6 shadow-warm sm:p-8 lg:col-span-7">
      <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-3">11 Indian languages + English</p>
      <div className="relative mt-6 h-[7rem] overflow-hidden" aria-live="polite">
        <div
          className="transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)]"
          style={{ transform: `translateY(-${index * 7}rem)` }}
        >
          {GREETINGS.map((item) => (
            <p
              key={item.id}
              className="flex h-[7rem] items-center text-[clamp(2rem,6vw,4.25rem)] leading-none"
              style={{ fontFamily: item.font }}
            >
              {item.devanagari || item.script}
            </p>
          ))}
        </div>
      </div>
      <p className="mt-4 line-clamp-2 text-body text-ink-2">{g.roman}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {GREETINGS.map((item, i) => (
          <PressSpring
            key={item.id}
            type="button"
            className={`${focusRing()} min-h-11 rounded-pill border px-4 text-caption transition-colors ${
              i === index ? "border-terracotta bg-terracotta text-sheet" : "border-rule text-ink-2 hover:bg-paper-2"
            }`}
            style={{ fontFamily: item.font }}
            onClick={() => setIndex(i)}
          >
            {item.script}
          </PressSpring>
        ))}
      </div>
      <div className="pointer-events-none absolute -bottom-24 -right-24 size-80 rounded-full bg-terracotta-50 opacity-80 blur-2xl" aria-hidden />
    </BentoShell>
  );
}

function VideoBento() {
  return (
    <BentoShell className="col-span-12 row-span-2 rounded-card bg-stage-bg p-5 text-stage-text md:col-span-6 lg:col-span-5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-caption uppercase tracking-[0.18em] text-stage-text-2">Video Companion</p>
        <span className="flex items-center gap-2 font-mono text-caption">
          <span className="size-2 rounded-full bg-neem animate-pulse" aria-hidden />
          Live
        </span>
      </div>
      <Link
        href="/app/video-call"
        className={`${focusRing()} relative mt-4 block aspect-[4/3] overflow-hidden rounded-tile`}
      >
        <Image
          src="/v4-media/companion-poster.jpg"
          alt="Sahara video companion guiding arm raises"
          fill
          className="object-cover"
          sizes="(max-width: 1024px) 100vw, 400px"
        />
        <div className="absolute bottom-3 left-3 rounded-tile bg-stage-bg/80 px-4 py-2 backdrop-blur">
          <p className="font-mono text-[12px] text-stage-text-2">ARM RAISES</p>
          <p className="font-display text-[2rem] leading-none">
            <CountUp value={7} />
          </p>
        </div>
      </Link>
      <p className="mt-4 text-body text-stage-text-2">
        Reps counted on the phone itself — video stays on the device, never uploaded.
      </p>
    </BentoShell>
  );
}

function WhatsAppBento() {
  const [msgs, setMsgs] = useState<(typeof WA_MESSAGES)[number][]>([]);
  const reduced = useReducedMotion();

  useEffect(() => {
    let i = 0;
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      if (i >= WA_MESSAGES.length) {
        window.setTimeout(() => {
          if (!cancelled) {
            setMsgs([]);
            i = 0;
            tick();
          }
        }, 5000);
        return;
      }
      const delay = reduced ? 0 : 1200;
      window.setTimeout(() => {
        if (cancelled) return;
        const msg = WA_MESSAGES[i];
        if (msg) setMsgs((m) => [...m, msg]);
        i += 1;
        window.setTimeout(tick, reduced ? 400 : 1100);
      }, delay);
    };
    tick();
    return () => {
      cancelled = true;
    };
  }, [reduced]);

  return (
    <BentoShell className="col-span-12 row-span-2 flex flex-col overflow-hidden rounded-card border border-rule bg-wa-chat md:col-span-6 lg:col-span-4">
      <div className="flex items-center gap-3 bg-wa-header px-4 py-3 text-sheet">
        <Image src="/icon.svg" alt="" width={36} height={36} className="rounded-lg" aria-hidden />
        <div>
          <p className="text-body font-bold">Sahara · Papa ji</p>
          <p className="text-caption opacity-80">Family updates</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        {msgs.map((m) => (
          <div
            key={`${m.time}-${m.text.slice(0, 12)}`}
            className={`max-w-[85%] rounded-card px-4 py-2.5 text-caption shadow-sm anim-msg ${
              m.dir === "out" ? "ml-auto rounded-tr-sm bg-wa-out" : "rounded-tl-sm bg-wa-in"
            }`}
          >
            <p>{m.text}</p>
            <p className="mt-1 text-right text-[11px] text-[#667781]">
              {m.time} {m.dir === "out" ? <span className="text-wa-tick">✓✓</span> : null}
            </p>
          </div>
        ))}
      </div>
    </BentoShell>
  );
}

function SafetyBento() {
  const [ms, setMs] = useState(212);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setMs(180 + Math.floor(Math.random() * 90)), 2400);
    return () => window.clearInterval(id);
  }, [reduced]);

  const onStop = () => {
    const t = performance.now();
    void fetch("/api/v4/safety/stop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trigger: "ui_stop_9", latencyMs: 0, sessionId: "landing" }),
    }).catch(() => undefined);
    setMs(Math.max(1, Math.round(performance.now() - t)));
  };

  return (
    <BentoShell className="col-span-12 row-span-2 flex flex-col justify-between overflow-hidden rounded-card bg-laal p-6 text-sheet md:col-span-6 lg:col-span-4 md:p-8">
      <p className="font-mono text-caption uppercase tracking-[0.18em] text-white/75">Safety, always on</p>
      <div className="relative mx-auto my-4 flex size-32 items-center justify-center">
        {[0, 0.8, 1.6].map((delay) => (
          <span
            key={delay}
            className="anim-safety-ring pointer-events-none absolute inset-0 rounded-card border-2 border-white/40"
            style={{ animationDelay: `${delay}s` }}
            aria-hidden
          />
        ))}
        <PressSpring
          type="button"
          onClick={onStop}
          className={`${focusRing()} relative flex size-28 flex-col items-center justify-center rounded-card bg-sheet text-laal shadow-2xl`}
          aria-label='Press 9 or say Ruko to pause Sahara'
        >
          <span className="font-display text-[3.5rem] leading-none">9</span>
          <span className="font-mono text-[11px] tracking-widest">WXYZ</span>
        </PressSpring>
      </div>
      <div>
        <p className="font-mono text-caption">
          Paused in <span className="font-bold">{ms}</span> ms
        </p>
        <p className="mt-2 font-display text-title leading-tight">Press 9 or say &ldquo;Ruko&rdquo;. Everything stops.</p>
      </div>
    </BentoShell>
  );
}

function PhysioBento() {
  return (
    <div id="physio" className="col-span-12 md:col-span-8 lg:col-span-4">
      <BentoShell className="row-span-2 rounded-card border border-rule bg-sheet p-6 shadow-warm md:p-8">
        <div className="flex items-center gap-4">
          <Image
            src={V4_MEDIA.physio.src}
            alt={V4_MEDIA.physio.alt}
            width={64}
            height={64}
            className="size-16 rounded-tile object-cover"
          />
          <div>
            <p className="text-body font-bold">Dr. Neha Mehta</p>
            <p className="text-caption text-ink-3">Physiotherapist · designs every program</p>
          </div>
        </div>
        <p className="mt-6 font-display text-title">Week 3 · Knee & Mobility</p>
        <ProgramProgressBar />
        <p className="mt-2 font-mono text-caption text-ink-3">Day 17 of 28 · 62%</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <span className="inline-flex min-h-11 items-center rounded-pill bg-terracotta-50 px-4 text-caption text-terracotta-dark">
            Knee & Mobility
          </span>
          <span className="inline-flex min-h-11 items-center rounded-pill bg-paper-2 px-4 text-caption text-ink-2">After a fracture</span>
          <span className="inline-flex min-h-11 items-center rounded-pill bg-paper-2 px-4 text-caption text-ink-2">Shoulder ease</span>
        </div>
      </BentoShell>
    </div>
  );
}

function ProgramProgressBar() {
  const [w, setW] = useState("0%");
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      setW("62%");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) setW("62%");
      },
      { threshold: 0.4 },
    );
    const node = ref.current;
    if (node) io.observe(node);
    return () => io.disconnect();
  }, [reduced]);
  return (
    <div className="mt-4 h-2.5 overflow-hidden rounded-pill bg-paper-2">
      <div
        ref={ref}
        className="h-full rounded-pill bg-neem transition-[width] duration-[1400ms] ease-[cubic-bezier(.22,1,.36,1)]"
        style={{ width: w }}
      />
    </div>
  );
}

function StatsBento() {
  return (
    <BentoShell className="col-span-12 flex flex-wrap items-center justify-around gap-6 rounded-card bg-ink p-6 text-paper md:col-span-4 lg:col-span-12">
      <StatBlock value={4} label="movements" />
      <StatDivider />
      <StatBlock value={10} label="minutes" />
      <StatDivider />
      <StatBlock value={1} label="phone call" />
      <StatDivider />
      <div className="text-center">
        <p className="font-display text-[clamp(2.5rem,6vw,4rem)] leading-none">
          &lt;
          <CountUp value={300} />
        </p>
        <p className="mt-2 font-mono text-caption uppercase tracking-widest text-paper/60">ms to stop</p>
      </div>
    </BentoShell>
  );
}

function StatBlock({ value, label }: { value: number; label: string }) {
  return (
    <div className="text-center">
      <p className="font-display text-[clamp(2.5rem,6vw,4rem)] leading-none">
        <CountUp value={value} />
      </p>
      <p className="mt-2 font-mono text-caption uppercase tracking-widest text-paper/60">{label}</p>
    </div>
  );
}

function StatDivider() {
  return <span className="hidden h-16 w-px bg-paper/20 md:block" aria-hidden />;
}