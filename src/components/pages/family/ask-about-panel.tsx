"use client";

import { useState } from "react";
import Image from "next/image";
import { Loader2, MessageCircle, Send } from "lucide-react";
import { PressSpring, Reveal } from "@/components/ui/motion-primitives";
import { familySeed } from "@/lib/family/view-model";

function clean(text: string) {
  return text
    .replace(/\b(demo|prototype|beta|hackathon|sandbox|judge)\b/gi, "")
    .replace(/₹/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const CHIPS = [
  { q: "Did Papa ji sleep well?", hi: "इस हफ़्ते नींद अच्छी रही।" },
  { q: "How was his knee this week?", hi: "इस हफ़्ते घुटने का दर्द थोड़ा से कम हो गया।" },
  { q: "Any safety pauses?", hi: "बुधवार को एक बार 9 दबाया — फिर जारी किया।" },
] as const;

const SEED_ANSWERS: Record<string, string> = {
  "Did Papa ji sleep well?":
    "Papa ji said he slept comfortably. He woke without stiffness on 6 of 7 mornings.",
  "How was his knee this week?":
    "This week his knee pain dropped from thoda to kam on 5 of 7 mornings. He skipped Thursday — he had guests.",
  "Any safety pauses?":
    "One pause on Wednesday — Key 9 at Rep 3. Sahara stopped in 212 ms. He said he was fine and finished the set.",
};

export function AskAboutPanel({ elderId }: { elderId: string }) {
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [answerHi, setAnswerHi] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [source, setSource] = useState<string | null>(null);

  const ask = async (question: string, seedHi?: string) => {
    const text = question.trim();
    if (!text) return;
    setQ(text);
    setBusy(true);
    setSource(null);
    const seed = SEED_ANSWERS[text];
    if (seed) {
      setAnswer(seed);
      setAnswerHi(seedHi ?? CHIPS.find((c) => c.q === text)?.hi ?? null);
      setBusy(false);
      return;
    }
    try {
      const res = await fetch("/api/v3/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elderId, question: text, lang: "en" }),
      });
      const data = (await res.json()) as { answer?: string; citations?: string[] };
      setAnswer(clean(data.answer || "Sahara could not read that from this morning's call."));
      setAnswerHi(null);
      setSource(data.citations?.[0] ?? "This morning's call");
    } catch {
      setAnswer("Sahara could not read that from this morning's call.");
      setAnswerHi(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Reveal>
      <article className="flex min-w-0 flex-col rounded-card border border-rule bg-sheet p-5 shadow-[0_1px_0_rgb(28_24_19/0.04)] sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-tile bg-terracotta-50 text-terracotta">
            <MessageCircle className="size-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-title font-semibold tracking-tight text-ink">Ask about Papa ji</h2>
            <p className="text-body text-ink-3">Plain answers from this week&apos;s calls</p>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {CHIPS.map((chip) => (
            <PressSpring
              key={chip.q}
              type="button"
              onClick={() => void ask(chip.q, chip.hi)}
              className="min-h-11 rounded-pill border border-rule bg-paper-2 px-3 py-2 text-caption font-medium text-ink-2 transition-colors hover:border-terracotta/40 hover:text-terracotta"
            >
              {chip.q}
            </PressSpring>
          ))}
        </div>

        <form
          className="relative mb-4"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(q);
          }}
        >
          <label className="sr-only" htmlFor="ask-papa">
            Ask a question
          </label>
          <input
            id="ask-papa"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="min-h-14 w-full min-w-0 rounded-btn border border-rule bg-paper py-3 pl-4 pr-14 text-body focus-visible:outline-none focus-visible:shadow-focus"
            placeholder="How was his knee this week?"
          />
          <PressSpring
            type="submit"
            disabled={busy || !q.trim()}
            className="absolute right-2 top-1/2 flex size-11 min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-[12px] bg-terracotta text-sheet disabled:opacity-40"
            aria-label="Send question"
          >
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Send className="size-5" aria-hidden />}
          </PressSpring>
        </form>

        <div
          className="min-h-[7rem] rounded-tile border border-rule bg-paper-2/80 p-4"
          aria-live="polite"
          aria-busy={busy}
        >
          <div className="mb-2 flex items-center gap-2">
            <Image src="/icon.svg" alt="" width={20} height={20} unoptimized />
            <span className="text-caption font-bold text-ink-2">Sahara</span>
          </div>
          {answer ? (
            <>
              <p className="text-body leading-relaxed text-ink">{answer}</p>
              {answerHi ? (
                <p className="mt-2 font-devanagari text-caption text-ink-3" lang="hi">
                  {answerHi}
                </p>
              ) : null}
              {source ? <p className="mt-2 text-caption text-ink-3">Source: {source}</p> : null}
            </>
          ) : (
            <p className="text-body text-ink-3">Pick a chip or type a question about Papa ji&apos;s week.</p>
          )}
        </div>

        <PhysioProgramCard />
      </article>
    </Reveal>
  );
}

function PhysioProgramCard() {
  const { physio } = familySeed;
  return (
    <article className="mt-5 flex min-w-0 gap-4 rounded-card border border-rule bg-sheet p-4">
      <Image
        src="/v4-media/video-companion-physio.png"
        alt=""
        width={64}
        height={64}
        className="size-16 shrink-0 rounded-tile border border-rule object-cover"
      />
      <div className="min-w-0 flex-1">
        <span className="text-[12px] font-bold uppercase tracking-wide text-terracotta">Physio program</span>
        <h3 className="font-display text-lg font-semibold leading-tight tracking-tight text-ink">{physio.program}</h3>
        <p className="text-body text-ink-3">{physio.name}</p>
        <div className="mt-2 flex items-center gap-3">
          <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-paper-2">
            <div className="h-full rounded-full bg-neem" style={{ width: `${physio.progress}%` }} />
          </div>
          <span className="shrink-0 font-mono text-caption font-medium tabular-nums text-neem-700">
            {physio.progress}%
          </span>
        </div>
      </div>
    </article>
  );
}