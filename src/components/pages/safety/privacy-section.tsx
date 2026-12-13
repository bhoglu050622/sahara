"use client";

import { Camera, Cpu, LockKeyhole, Shield } from "lucide-react";
import { Reveal, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { CAMERA_PRIVACY_LABEL } from "@/v4/contracts";

const ITEMS = [
  {
    Icon: Camera,
    title: "Short frames, never saved",
    body: CAMERA_PRIVACY_LABEL.en,
    hindi: CAMERA_PRIVACY_LABEL.hi,
  },
  {
    Icon: Cpu,
    title: "Reps counted locally",
    body: "Pose tracking for video companion runs on Papa ji's phone. Counts sync as numbers — not raw video.",
  },
  {
    Icon: LockKeyhole,
    title: "Call audio not kept",
    body: "Morning call audio is not stored after the session. Transcripts and summaries are kept about 30 days, then deleted on request.",
  },
  {
    Icon: Shield,
    title: "Safety alerts stay honest",
    body: "Urgent messages quote Papa ji's own words. Routine WhatsApp summaries respect the consent settings Rohit manages.",
  },
] as const;

export function PrivacySection() {
  return (
    <section id="privacy" className="border-t border-rule bg-sheet px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-[1240px] min-w-0">
        <Reveal className="mb-10 max-w-2xl md:mb-14">
          <h2 className="font-display text-h2 font-semibold tracking-[-0.02em] text-balance">Your privacy</h2>
          <p className="mt-3 text-body text-ink-2">Plain language for families and anyone reviewing data practices.</p>
        </Reveal>
        <StaggerList className="grid min-w-0 gap-4 sm:grid-cols-2">
          {ITEMS.map((item) => (
            <StaggerItem key={item.title}>
              <article className="h-full rounded-card border border-rule bg-paper p-6 transition-colors hover:bg-paper-2/80">
                <item.Icon className="size-8 text-terracotta" aria-hidden />
                <h3 className="mt-4 font-display text-title font-semibold text-ink">{item.title}</h3>
                <p className="mt-2 text-body text-ink-2">{item.body}</p>
                {"hindi" in item && item.hindi ? (
                  <p className="font-devanagari mt-2 text-body text-ink-3" lang="hi">
                    {item.hindi}
                  </p>
                ) : null}
              </article>
            </StaggerItem>
          ))}
        </StaggerList>
      </div>
    </section>
  );
}