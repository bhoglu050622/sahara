"use client";

import Image from "next/image";
import { Reveal } from "@/components/ui/motion-primitives";
import { V4_MEDIA } from "@/v4/contracts";

export function SafetyHero() {
  return (
    <section className="px-4 pb-12 pt-10 sm:px-6 md:pb-16 md:pt-14">
      <div className="mx-auto grid max-w-[1240px] min-w-0 grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="min-w-0 lg:col-span-6">
          <p className="font-mono text-caption font-semibold uppercase tracking-[0.2em] text-neem-700">Clinical safety</p>
          <h1 className="mt-3 font-display text-[clamp(2.25rem,6vw,3.5rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-balance text-ink">
            Safe movement, never medical advice
          </h1>
          <p className="font-devanagari mt-4 text-lead leading-relaxed text-ink-2" lang="hi">
            सुरक्षित हरकत, कभी डॉक्टरी सलाह नहीं
          </p>
          <p className="mt-4 max-w-xl text-body text-ink-2">
            Sahara guides Papa ji through chair-safe knee and mobility moves from Dr. Neha Mehta&apos;s Week 3 program.
            When something sounds urgent, the session stops and Rohit hears right away.
          </p>
          <p className="mt-6 inline-flex min-h-11 items-center rounded-pill border border-rule bg-dhoop-100/70 px-4 text-small font-semibold text-ink">
            Exercise companion, not a doctor
          </p>
        </Reveal>
        <Reveal className="min-w-0 lg:col-span-6">
          <figure className="overflow-hidden rounded-card border border-rule bg-sheet shadow-warm">
            <div className="relative aspect-[4/3] w-full min-h-[220px]">
              <Image
                src={V4_MEDIA.mobility.src}
                alt={V4_MEDIA.mobility.alt}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 560px"
                priority
              />
            </div>
            <figcaption className="border-t border-rule px-5 py-4 text-caption text-ink-3">
              Papa ji — seated, gentle mobility at home in Indore
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}