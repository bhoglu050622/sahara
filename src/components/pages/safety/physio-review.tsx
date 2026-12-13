"use client";

import Image from "next/image";
import Link from "next/link";
import { Quote } from "lucide-react";
import { Reveal } from "@/components/ui/motion-primitives";
import { V4_MEDIA } from "@/v4/contracts";
import { safetyFocusRing } from "@/components/pages/safety/safety-shared";

export function PhysioReview() {
  return (
    <section id="clinical-review" className="border-t border-rule px-4 py-16 sm:px-6 md:py-24">
      <h2 className="sr-only">Reviewed by care team</h2>
      <Reveal className="mx-auto max-w-[1240px] min-w-0">
        <figure className="overflow-hidden rounded-card border border-rule bg-sheet shadow-warm">
          <div className="grid min-w-0 md:grid-cols-12">
            <Image
              src={V4_MEDIA.physio.src}
              alt={V4_MEDIA.physio.alt}
              width={V4_MEDIA.physio.w}
              height={V4_MEDIA.physio.h}
              className="min-h-[240px] w-full object-cover md:col-span-4"
            />
            <blockquote className="flex min-w-0 flex-col justify-center p-8 md:col-span-8 md:p-12">
              <p className="font-mono text-caption uppercase tracking-[0.2em] text-terracotta">Reviewed by</p>
              <Quote className="mt-4 size-10 text-terracotta" aria-hidden />
              <p className="mt-4 font-display text-h3 leading-snug text-balance">
                &ldquo;Consistency heals knees. Sahara makes the Week 3 routine feel like a friend calling — and never
                pushes through pain.&rdquo;
              </p>
              <figcaption className="mt-6 text-body text-ink-2">
                <strong className="text-ink">Dr. Neha Mehta</strong> · MPT Ortho · Week 3 Knee &amp; Mobility
              </figcaption>
              <Link
                href="/family/schedule"
                className={`${safetyFocusRing()} mt-6 inline-flex min-h-11 max-w-max items-center text-body font-semibold text-neem-800 underline-offset-4 hover:underline`}
              >
                See movement limits on the family schedule
              </Link>
            </blockquote>
          </div>
        </figure>
      </Reveal>
    </section>
  );
}