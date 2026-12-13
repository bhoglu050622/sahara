"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Check, CheckCircle2, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Reveal } from "@/components/ui/motion-primitives";

const IMAGES = {
  1: { src: "/v4-media/rohit-bengaluru-whatsapp.png", alt: "Rohit in Bengaluru reading a WhatsApp update from Sahara" },
  2: { src: "/v4-media/hero-papaji-veranda.png", alt: "Papa ji on the veranda in Indore, morning light" },
  3: { src: "/v4-media/video-companion-physio.png", alt: "Dr. Neha Mehta, physiotherapist for the mobility routine" },
} as const;

export function SignupHeroPanel({ step }: { step: 1 | 2 | 3 }) {
  const reduced = useReducedMotion();
  const [waPhase, setWaPhase] = useState(0);
  const media = IMAGES[step];

  useEffect(() => {
    if (reduced) {
      setWaPhase(3);
      return;
    }
    setWaPhase(0);
    const t1 = window.setTimeout(() => setWaPhase(1), 400);
    const t2 = window.setTimeout(() => setWaPhase(2), 1200);
    const t3 = window.setTimeout(() => setWaPhase(3), 2600);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [reduced, step]);

  return (
    <section
      className="relative min-h-[12rem] max-h-[13.5rem] min-w-0 overflow-hidden rounded-card border border-rule/40 shadow-warm lg:min-h-[min(760px,85vh)] lg:max-h-none"
      aria-hidden={false}
    >
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-ink/70 via-ink/15 to-transparent" />
      <MotionSafeImage key={media.src} src={media.src} alt={media.alt} reduced={reduced} />
      <div className="absolute top-3 left-3 z-20 flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-pill border border-rule/50 bg-sheet/95 px-3 py-1.5 shadow-warm-sm backdrop-blur-sm">
        <Image src="/v4-media/companion-poster.jpg" alt="" width={20} height={20} className="size-5 rounded-full object-cover" />
        <span className="truncate text-caption font-medium text-ink-2">
          {step === 1 ? "Rohit · Bengaluru" : step === 2 ? "Papa ji · Indore" : "Dr. Neha Mehta · MPT"}
        </span>
      </div>
      <div className="absolute right-3 bottom-3 left-3 z-20 hidden min-w-0 sm:block lg:right-auto lg:bottom-5 lg:left-5 lg:w-[min(100%,380px)]">
        <Reveal className="min-w-0">
          <div className="overflow-hidden rounded-card border border-rule/50 bg-sheet shadow-warm">
            <div className="flex items-center gap-3 bg-wa-header px-4 py-2.5">
              <Core />
              <div className="min-w-0 flex-1">
                <p className="text-caption font-bold text-white leading-tight">Sahara</p>
                <p className="text-[11px] text-white/75 leading-tight">online</p>
              </div>
              <MessageCircle className="size-5 shrink-0 text-white" aria-hidden />
            </div>
            <div className="space-y-2.5 bg-wa-chat px-3 py-3">
              <WaBubble show={waPhase >= 1} align="start">
                <p className="text-caption text-ink leading-snug">Papa ji finished all 4 movements today</p>
                <p className="mt-1 text-[13px] text-ink-2 leading-snug">
                  Knee pain: <span className="text-ink-3 line-through">thoda</span> →{" "}
                  <span className="font-bold text-neem-700">kam</span>
                </p>
                <p className="font-devanagari mt-1 text-[12px] text-ink-3">पापा जी ने आज सारे 4 व्यायाम पूरे किए</p>
                <p className="mt-1 text-end font-mono text-[10px] text-ink-3 tabular-nums">7:26 AM</p>
              </WaBubble>
              {waPhase === 2 ? (
                <WaBubble show align="end">
                  <div className="flex items-center gap-1.5" aria-label="Rohit is typing">
                    <span className="size-1.5 animate-pulse rounded-full bg-ink-3 motion-reduce:animate-none" />
                    <span className="size-1.5 animate-pulse rounded-full bg-ink-3 motion-reduce:animate-none [animation-delay:200ms]" />
                    <span className="size-1.5 animate-pulse rounded-full bg-ink-3 motion-reduce:animate-none [animation-delay:400ms]" />
                  </div>
                </WaBubble>
              ) : null}
              <WaBubble show={waPhase >= 3} align="end">
                <p className="text-caption text-ink leading-snug">Thank you Sahara</p>
                <div className="mt-1 flex items-center justify-end gap-1">
                  <span className="font-mono text-[10px] text-ink-3 tabular-nums">7:27 AM</span>
                  <Check className="size-3.5 text-wa-tick" aria-hidden />
                  <Check className="-ms-2 size-3.5 text-wa-tick" aria-hidden />
                </div>
              </WaBubble>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-rule/40 bg-sheet px-4 py-2.5">
              <span className="text-[12px] font-medium text-ink-3">7:26 AM · Indore → Bengaluru</span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-neem-50 px-2 py-0.5 text-[11px] font-bold text-neem-700">
                <CheckCircle2 className="size-3.5" aria-hidden />
                Delivered
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Core() {
  return (
    <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/20">
      <Image src="/v4-media/companion-poster.jpg" alt="" width={20} height={20} className="size-5 rounded-full object-cover" />
    </div>
  );
}

function WaBubble({
  children,
  show,
  align,
}: {
  children: ReactNode;
  show: boolean;
  align: "start" | "end";
}) {
  if (!show) return null;
  const alignClass = align === "end" ? "justify-end" : "justify-start";
  const bubbleClass =
    align === "end"
      ? "rounded-card rounded-tr-sm bg-wa-out border border-black/5"
      : "rounded-card rounded-tl-sm bg-wa-in border border-black/5";
  return (
    <div className={`flex ${alignClass} motion-safe:animate-[fade-up_0.5s_cubic-bezier(0.22,1,0.36,1)_both] motion-reduce:animate-none`}>
      <div className={`max-w-[92%] px-3 py-2 shadow-sm ${bubbleClass}`}>{children}</div>
    </div>
  );
}

function MotionSafeImage({
  src,
  alt,
  reduced,
}: {
  src: string;
  alt: string;
  reduced: boolean | null;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(min-width: 1024px) 55vw, 100vw"
      className={`object-cover object-center ${reduced ? "" : "anim-ken-burns"}`}
      priority={src.includes("rohit")}
    />
  );
}