"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { Reveal } from "@/components/ui/motion-primitives";
import { BilingualLine } from "@/components/hydrogen/bilingual";
import { GREETINGS } from "@/components/hydrogen/greetings";
import { focusRing } from "@/components/pages/landing/shared";

export function LanguageRibbon() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [audioNote, setAudioNote] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || paused) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % GREETINGS.length), 2400);
    return () => window.clearInterval(id);
  }, [reduced, paused]);

  const current = GREETINGS[active] ?? GREETINGS[0];

  return (
    <section
      className="border-y border-rule bg-paper-2"
      aria-label="Fourteen language greetings"
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <GreetingMarqueeStrip reduced={!!reduced} />
      <div className="mx-auto max-w-[1240px] min-w-0 px-4 py-6 sm:px-6">
        <Reveal>
          <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-3">Choose a greeting</p>
          <ul
            className="mt-3 flex list-none gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {GREETINGS.map((g, i) => (
              <li key={g.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActive(i);
                    setAudioNote(true);
                    setPaused(true);
                  }}
                  className={`${focusRing()} min-h-11 rounded-pill border px-4 py-2 text-body transition-colors ${
                    i === active ? "border-terracotta bg-terracotta text-sheet" : "border-rule bg-sheet text-ink-2 hover:bg-paper"
                  }`}
                  style={{ fontFamily: g.font }}
                  aria-pressed={i === active}
                >
                  {g.script}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-card border border-rule bg-sheet p-4">
            <BilingualLine
              roman={current.roman}
              devanagari={current.devanagari}
              romanClassName="text-elder font-bold"
              devanagariClassName="mt-2 text-body text-ink-3"
            />
            {audioNote ? (
              <p className="mt-3 text-caption text-ink-3" role="status">
                Audio not available yet — read the captions below.
                <span className="mt-1 block font-devanagari" lang="hi">
                  ऑडियो अभी उपलब्ध नहीं — कैप्शन पढ़ें
                </span>
              </p>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function GreetingMarqueeStrip({ reduced }: { reduced: boolean }) {
  const labels = GREETINGS.map((g) => g.script);
  if (reduced) {
    return (
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 px-4 py-3" aria-hidden>
        {labels.map((script) => (
          <span key={script} className="font-devanagari text-body text-ink-3">
            {script}
          </span>
        ))}
      </div>
    );
  }
  return <MarqueeLoop items={[...labels, ...labels]} />;
}

function MarqueeLoop({ items }: { items: string[] }) {
  const x = useMotionValue(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const half = node.scrollWidth / 2;
    if (half <= 0) return;
    const controls = animate(x, [-half, 0], { duration: 40, ease: "linear", repeat: Infinity });
    return () => controls.stop();
  }, [x, items]);

  return (
    <div className="min-w-0 overflow-hidden py-3" aria-hidden>
      <motion.div ref={ref} className="flex w-max gap-8 px-4" style={{ x }}>
        {items.map((script, i) => (
          <span key={`${script}-${i}`} className="flex shrink-0 items-center gap-8 font-devanagari text-title text-ink-3">
            {script}
            <span className="size-2 rotate-45 bg-terracotta/40" />
          </span>
        ))}
      </motion.div>
    </div>
  );
}