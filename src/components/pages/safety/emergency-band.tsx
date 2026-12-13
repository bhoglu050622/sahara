"use client";

import Link from "next/link";
import { Phone } from "lucide-react";
import { Reveal } from "@/components/ui/motion-primitives";
import { safetyFocusRing } from "@/components/pages/safety/safety-shared";

export function EmergencyBand() {
  return (
    <section id="emergency" className="border-t border-rule px-4 py-16 sm:px-6 md:py-20">
      <Reveal className="mx-auto max-w-[1240px] min-w-0">
        <EmergencyCard />
      </Reveal>
    </section>
  );
}

function EmergencyCard() {
  return (
    <div className="grid min-w-0 gap-6 rounded-card border border-rule bg-laal-50 p-8 md:grid-cols-[1fr_auto] md:items-center">
      <div className="min-w-0">
        <h2 className="font-display text-h3 font-semibold text-ink">If it is an emergency</h2>
        <p className="mt-2 text-body text-ink-2">
          Sahara coaches movement. It does not place emergency calls. Papa ji or Rohit should dial{" "}
          <strong className="text-ink">112</strong> when help is needed right away.
        </p>
        <p className="mt-2 text-caption text-ink-3" data-testid="safety-emergency-numbers">
          India: 112 · 108 · Elderline 14567 · Tele-MANAS 14416
        </p>
      </div>
      <a
        href="tel:112"
        className={`${safetyFocusRing()} inline-flex min-h-[88px] min-w-[11rem] items-center justify-center gap-2 rounded-btn bg-laal px-6 text-title font-bold text-sheet hover:bg-laal-dark`}
      >
        <Phone className="size-7" aria-hidden />
        Call 112
      </a>
      <p className="text-caption text-ink-3 md:col-span-2">
        <Link href="/elder/sos" className={`${safetyFocusRing()} font-semibold text-neem-800 underline`}>
          Elder help screen
        </Link>{" "}
        also lists Rohit&apos;s call and WhatsApp when Papa ji needs family support.
      </p>
    </div>
  );
}