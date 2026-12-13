"use client";

import { Check, X } from "lucide-react";
import { Reveal, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";

const DOES = [
  "Guides four chair-safe movements designed with Dr. Neha Mehta, MPT Ortho",
  "Asks about pain before and after — Kam, Thoda, Bahut",
  "Stops the moment Papa ji presses 9, says “Ruko”, or mentions a red-flag phrase",
  "Sends Rohit a WhatsApp safety note with Papa ji's own words quoted",
] as const;

const DOES_NOT = [
  "Diagnose conditions or read vitals",
  "Prescribe medicine or replace a clinician",
  "Push through pain or ignore “Bahut”",
  "Dial 112 on Papa ji's phone — family or Papa ji place emergency calls",
] as const;

export function DoesColumns() {
  return (
    <section id="what-sahara-does" className="border-t border-rule px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-[1240px] min-w-0">
        <Reveal className="mb-10 max-w-2xl md:mb-14">
          <h2 className="font-display text-h2 font-semibold tracking-[-0.02em] text-balance">What Sahara does and does not do</h2>
          <p className="mt-3 text-body text-ink-2">
            Plain language for families, clinicians, and anyone reviewing how we handle risk.
          </p>
        </Reveal>
        <StaggerList className="grid min-w-0 gap-4 md:grid-cols-2 md:gap-6">
          <StaggerItem>
            <article className="h-full rounded-card border border-rule bg-sheet p-6 shadow-warm md:p-8">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-11 items-center justify-center rounded-tile bg-neem-50 text-neem-700" aria-hidden>
                  <Check className="size-6" />
                </span>
                <h3 className="font-display text-title font-semibold text-ink">Sahara does</h3>
              </div>
              <ul className="mt-6 space-y-4 text-body text-ink-2">
                {DOES.map((line) => (
                  <li key={line} className="flex gap-3">
                    <Check className="mt-1 size-5 shrink-0 text-neem" aria-hidden />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </article>
          </StaggerItem>
          <StaggerItem>
            <article className="h-full rounded-card border border-rule bg-paper-2/80 p-6 md:p-8">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-11 items-center justify-center rounded-tile bg-laal-50 text-laal" aria-hidden>
                  <X className="size-6" />
                </span>
                <h3 className="font-display text-title font-semibold text-ink">Sahara does not</h3>
              </div>
              <ul className="mt-6 space-y-4 text-body text-ink-2">
                {DOES_NOT.map((line) => (
                  <li key={line} className="flex gap-3">
                    <X className="mt-1 size-5 shrink-0 text-laal" aria-hidden />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </article>
          </StaggerItem>
        </StaggerList>
      </div>
    </section>
  );
}