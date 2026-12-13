"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCheck, ShieldCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Reveal } from "@/components/ui/motion-primitives";
import { familySeed } from "@/lib/family/view-model";

type PreviewMsg = {
  id: string;
  inbound: boolean;
  text: string;
  devanagari?: string;
  time: string;
  safety?: boolean;
};

const PREVIEW: PreviewMsg[] = [
  {
    id: "sun-main",
    inbound: true,
    text: "Namaste Rohit — Papa ji finished his Week-3 Knee routine. 11 min, 4/4 movements. Knee: thoda → kam.",
    devanagari: "नमस्ते रोहित — पापा जी ने वीक-3 पूरा किया।",
    time: "Today 7:26",
  },
  {
    id: "sun-reply",
    inbound: false,
    text: "Thank you, Sahara. I'll call Papa ji this evening.",
    time: "Today 7:28",
  },
  {
    id: "wed-safety",
    inbound: true,
    safety: true,
    text: "Papa ji pressed 9 at Rep 3 — Sahara paused in 212 ms, he said he was fine and continued.",
    devanagari: "पापा जी ने 9 दबाया — 212 ms में रुक गई।",
    time: "Wed 7:19",
  },
];

function TypingIndicator() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <motion.div
      className="flex items-center gap-2 px-1"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.8 }}
    >
      <div className="flex items-center gap-1 rounded-full border border-black/5 bg-wa-in px-3 py-2 shadow-sm">
        {[0, 0.15, 0.3].map((d) => (
          <motion.span
            key={d}
            className="size-1.5 rounded-full bg-ink-3"
            animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: d }}
          />
        ))}
      </div>
      <span className="text-caption text-ink-3">Sahara is typing…</span>
    </motion.div>
  );
}

export function WhatsappPreview() {
  const latest = familySeed.whatsapp.find((m) => m.id === "sun-update");
  const headline = latest?.text ?? PREVIEW[0].text;

  return (
    <Reveal>
      <article
        className="flex min-w-0 flex-col overflow-hidden rounded-card border border-rule bg-sheet shadow-[0_1px_0_rgb(28_24_19/0.04)]"
        aria-label="WhatsApp updates preview"
      >
        <div className="flex items-center gap-3 bg-wa-header px-5 py-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/30 bg-white/20">
            <Image src="/icon.svg" alt="" width={24} height={24} unoptimized />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-body font-bold leading-tight text-white">Sahara · Papa ji</div>
            <div className="text-caption text-white/80">Daily &amp; AI Weekly WhatsApp updates</div>
          </div>
          <Link
            href="/family/whatsapp"
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-white/15 px-3 text-[12px] font-semibold text-white transition-colors hover:bg-white/25"
          >
            Open hub
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        <motion.div
          className="min-h-[280px] space-y-3 bg-wa-chat p-4 sm:min-h-[320px]"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.08 } },
          }}
        >
          <motion.p
            variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}
            className="sr-only"
          >
            {headline}
          </motion.p>
          {PREVIEW.map((m) => (
            <motion.div
              key={m.id}
              variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
              className={`max-w-[88%] rounded-tile px-3.5 py-2.5 shadow-sm ${
                m.inbound
                  ? "rounded-tl-sm border border-black/5 bg-wa-in"
                  : "ml-auto rounded-tr-sm bg-wa-out"
              }`}
            >
              {m.safety ? (
                <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-laal-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-laal">
                  <ShieldCheck className="size-3" aria-hidden />
                  Safety
                </span>
              ) : null}
              <p className="text-[15px] leading-snug text-ink">{m.text}</p>
              {m.devanagari ? (
                <p className="mt-1 font-devanagari text-caption text-ink-3" lang="hi">
                  {m.devanagari}
                </p>
              ) : null}
              <div className="mt-1 flex items-center justify-end gap-1">
                <span className="font-mono text-[11px] text-ink-3">{m.time}</span>
                {!m.inbound ? <CheckCheck className="size-3.5 text-wa-tick" aria-label="Read" /> : null}
              </div>
            </motion.div>
          ))}
          <TypingIndicator />
        </motion.div>
      </article>
    </Reveal>
  );
}