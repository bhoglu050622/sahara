"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { InViewSection } from "@/components/landing/in-view-section";
import { CAST } from "@/v4/contracts";

const STEPS = [
  {
    title: "Sahara rings any phone",
    body: `Keypad or smartphone — no app for ${CAST.elder.salutation.en}. Sahara calls at the time your family sets.`,
    image: "/images/morning-keypad-closeup.webp",
    alt: "Close-up of an elder's hand pressing keys on a simple phone during a morning call",
    wide: false,
  },
  {
    title: "Gentle voice-guided movement",
    body: "A slow, warm female voice in their mother tongue. Sahara pauses when they speak or press 9.",
    image: "/v4-media/papaji-gentle-mobility.png",
    alt: CAST.elder.salutation.en + " seated at home doing a gentle mobility exercise",
    wide: true,
  },
  {
    title: "Peace of mind on WhatsApp",
    body: `A short morning note to ${CAST.son.name.en} and ${CAST.physio.name.en} — adherence, energy, and when to check in.`,
    image: "/v4-media/rohit-bengaluru-whatsapp.png",
    alt: `${CAST.son.name.en} in Bengaluru reading a WhatsApp update on his phone`,
    wide: true,
  },
] as const;

export function HowMorningWorks() {
  return (
    <InViewSection id="how" className="border-t border-rule bg-paper-2 px-5 py-14 md:px-8 md:py-24">
      <div className="mx-auto max-w-[1240px]">
        <p className="font-mono text-small font-semibold uppercase tracking-wider text-ink-3">Morning rhythm</p>
        <h2 className="mt-2 max-w-2xl font-display text-h3 font-semibold text-balance md:text-h2">
          How every morning works
        </h2>
        <ul className="mt-12 grid gap-8 md:grid-cols-3 md:gap-6 lg:gap-8">
          {STEPS.map((step, i) => (
            <motion.li
              key={step.title}
              className="group flex flex-col overflow-hidden rounded-xl border border-rule bg-sheet"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.42, delay: i * 0.07 }}
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-paper">
                <Image
                  src={step.image}
                  alt={step.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <span className="font-mono text-caption font-bold text-neem-800">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 font-display text-title font-semibold leading-snug">{step.title}</h3>
                <p className="mt-2 text-small leading-relaxed text-ink-2">{step.body}</p>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </InViewSection>
  );
}