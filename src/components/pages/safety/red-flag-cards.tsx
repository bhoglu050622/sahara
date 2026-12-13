"use client";

import { useId, useState } from "react";
import { Activity, ChevronDown, Footprints, HeartPulse, Zap } from "lucide-react";
import { PressSpring, Reveal, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { safetyFocusRing } from "@/components/pages/safety/safety-shared";

const FLAGS = [
  {
    id: "chest",
    Icon: HeartPulse,
    title: "Chest pain",
    hindi: "सीने में दर्द",
    summary: "Sahara stops coaching, suggests calling 112 or family, and alerts Rohit immediately.",
    detail:
      "Tier 1 — session ends. Papa ji hears a calm line to sit and breathe. Rohit receives WhatsApp with Papa ji's phrase quoted. Sahara never places the emergency call.",
  },
  {
    id: "dizziness",
    Icon: Activity,
    title: "Dizziness or fainting",
    hindi: "चक्कर या बेहोशी",
    summary: "Same urgent path: pause, 112 guidance, family alert.",
    detail:
      "Includes severe dizziness with sweating or feeling faint during a move. Sahara asks once if Tier 2 wording is unclear; a clear yes escalates like Tier 1.",
  },
  {
    id: "joint",
    Icon: Zap,
    title: "Sharp joint pain",
    hindi: "अचानक तेज़ जोड़ों का दर्द",
    summary: "Movement stops; Rohit sees which exercise was active.",
    detail:
      "Sharp new pain during a rep ends the set. Sahara logs the move name and pain words. Dr. Neha's seated and knee limits from the family schedule stay enforced.",
  },
  {
    id: "fall",
    Icon: Footprints,
    title: "Fall or cannot bear weight",
    hindi: "गिरना या चल न पाना",
    summary: "Immediate stop with welfare-check ladder if Papa ji does not answer a callback.",
    detail:
      "Falls with head strike or inability to stand trigger Tier 1. Family ladder: second contact at T+2 if unacknowledged, callback at T+5, clinician on file at T+10 when listed.",
  },
] as const;

export function RedFlagCards() {
  return (
    <section id="red-flags" className="border-t border-rule px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-[1240px] min-w-0">
        <Reveal className="mb-10 max-w-2xl md:mb-14">
          <h2 className="font-display text-h2 font-semibold tracking-[-0.02em] text-balance">Red flags we watch for</h2>
          <p className="mt-3 text-body text-ink-2" data-testid="safety-limits">
            Examples — not an exhaustive clinical list. Sahara hears words only; it cannot see, sense, or know where
            someone is, and never dials 112 itself.
          </p>
        </Reveal>
        <StaggerList className="grid min-w-0 gap-4 sm:grid-cols-2">
          {FLAGS.map((flag) => (
            <StaggerItem key={flag.id} className="min-w-0">
              <RedFlagCard {...flag} />
            </StaggerItem>
          ))}
        </StaggerList>
      </div>
    </section>
  );
}

function RedFlagCard({
  Icon,
  title,
  hindi,
  summary,
  detail,
}: (typeof FLAGS)[number]) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <article className="flex h-full min-w-0 flex-col rounded-card border border-rule bg-sheet shadow-warm">
      <div className="flex gap-4 p-6">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-tile bg-laal-50 text-laal" aria-hidden>
          <Icon className="size-6" />
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-title font-semibold text-ink">{title}</h3>
          <p className="font-devanagari mt-1 text-body text-ink-3" lang="hi">
            {hindi}
          </p>
          <p className="mt-3 text-body text-ink-2">{summary}</p>
        </div>
      </div>
      <ResponsePanel open={open} panelId={panelId} detail={detail} />
      <PressSpring
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={`${safetyFocusRing()} flex min-h-11 w-full items-center justify-between border-t border-rule px-6 py-3 text-body font-semibold text-neem-800`}
      >
        {open ? "Hide response steps" : "What Sahara does"}
        <ChevronDown className={`size-5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </PressSpring>
    </article>
  );
}

function ResponsePanel({ open, panelId, detail }: { open: boolean; panelId: string; detail: string }) {
  if (!open) return null;
  return (
    <div id={panelId} className="border-t border-rule bg-paper-2/50 px-6 py-4 text-body text-ink-2">
      {detail}
    </div>
  );
}