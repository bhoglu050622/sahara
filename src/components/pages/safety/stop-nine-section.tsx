"use client";

import { useCallback, useId, useState } from "react";
import { MessageCircle, PauseCircle, Phone } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { PressSpring, Reveal } from "@/components/ui/motion-primitives";
import { STOP_BUDGET_MS, STOP_MEDIAN_MS, safetyFocusRing } from "@/components/pages/safety/safety-shared";

const TIMELINE = [
  {
    step: 1,
    title: "Papa ji presses 9 or says “Ruko”",
    body: "Keypad 9 works on any phone — no voice model required. Sahara also listens for stop words in Papa ji's language.",
  },
  {
    step: 2,
    title: "Sahara stops speaking",
    body: "Playback and coaching cut immediately. A calm line plays on the call so Papa ji knows the session paused.",
  },
  {
    step: 3,
    title: "Rohit gets WhatsApp",
    body: "The family sees a safety alert with Papa ji's words quoted. Rohit can tap “I will call now” to take over.",
  },
] as const;

export function StopNineSection() {
  const reduced = useReducedMotion();
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const liveRegionId = useId();

  const onTryStop = useCallback(() => {
    const start = performance.now();
    setPending(true);
    void fetch("/api/v4/safety/stop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trigger: "ui_stop_9", latencyMs: 0, sessionId: "safety-page" }),
    })
      .catch(() => undefined)
      .finally(() => {
        setLastMs(Math.max(1, Math.round(performance.now() - start)));
        setPending(false);
      });
  }, []);

  const shownMs = lastMs ?? STOP_MEDIAN_MS;

  return (
    <section id="stop-nine" className="border-t border-rule bg-paper-2/40 px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-[1240px] min-w-0">
        <Reveal className="mb-10 max-w-2xl md:mb-14">
          <p className="font-mono text-caption uppercase tracking-[0.2em] text-laal">Key 9 · Ruko</p>
          <h2 className="mt-3 font-display text-h2 font-semibold tracking-[-0.02em] text-balance">
            Three layers. One pause.
          </h2>
          <p className="mt-3 text-body text-ink-2">
            Any one layer is enough to stop — even if speech recognition picked the wrong language.
          </p>
        </Reveal>

        <div className="grid min-w-0 gap-8 lg:grid-cols-12 lg:gap-10">
          <Reveal className="min-w-0 lg:col-span-5">
            <StopStatCard
              shownMs={shownMs}
              pending={pending}
              reduced={!!reduced}
              liveRegionId={liveRegionId}
              onTryStop={onTryStop}
            />
          </Reveal>

          <Reveal className="min-w-0 lg:col-span-7">
            <ol
              className="relative space-y-6 border-l border-rule pl-6"
              aria-label="What happens when Papa ji stops Sahara"
            >
              {TIMELINE.map((item, index) => (
                <li key={item.step} className="relative min-w-0">
                  <span
                    className="absolute -left-[calc(1.5rem+5px)] top-1 flex size-10 items-center justify-center rounded-full border border-rule bg-sheet font-mono text-caption font-bold text-ink"
                    aria-hidden
                  >
                    {item.step}
                  </span>
                  <div className="rounded-card border border-rule bg-sheet p-5 shadow-warm">
                    <h3 className="font-display text-title font-semibold text-ink">{item.title}</h3>
                    <p className="mt-2 text-body text-ink-2">{item.body}</p>
                    {index === 0 ? (
                      <p className="mt-3 flex items-center gap-2 text-caption text-ink-3">
                        <Phone className="size-4 shrink-0" aria-hidden />
                        Works on keypad phones in Indore
                      </p>
                    ) : null}
                    {index === 1 ? (
                      <p className="mt-3 flex items-center gap-2 text-caption text-ink-3">
                        <PauseCircle className="size-4 shrink-0" aria-hidden />
                        Audio cuts before the next coaching line
                      </p>
                    ) : null}
                    {index === 2 ? (
                      <p className="mt-3 flex items-center gap-2 text-caption text-ink-3">
                        <MessageCircle className="size-4 shrink-0" aria-hidden />
                        Rohit Prasad · Bengaluru
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function StopStatCard({
  shownMs,
  pending,
  reduced,
  liveRegionId,
  onTryStop,
}: {
  shownMs: number;
  pending: boolean;
  reduced: boolean;
  liveRegionId: string;
  onTryStop: () => void;
}) {
  return (
    <div className="flex h-full flex-col rounded-card border border-rule bg-laal p-6 text-sheet shadow-warm md:p-8">
      <p className="font-mono text-caption uppercase tracking-[0.18em] text-white/80">Measured server round trip</p>
      <p className="mt-4 font-display text-[3.5rem] font-semibold leading-none tabular-nums">
        <span data-testid="safety-stop-ms">{shownMs}</span>
        <span className="text-title font-normal text-white/90"> ms</span>
      </p>
      <p className="mt-2 text-body text-white/90">
        Median replay harness: <strong>{STOP_MEDIAN_MS} ms</strong>. Product budget: under{" "}
        <strong>{STOP_BUDGET_MS} ms</strong>.
      </p>
      <div id={liveRegionId} className="sr-only" aria-live="polite" aria-atomic="true">
        {pending ? "Recording stop latency…" : lastMsAnnouncement(shownMs)}
      </div>
      <PressSpring
        type="button"
        disabled={pending}
        onClick={onTryStop}
        aria-describedby={liveRegionId}
        className={`${safetyFocusRing()} mt-8 flex min-h-[88px] w-full flex-col items-center justify-center gap-1 rounded-tile bg-sheet px-4 text-laal disabled:opacity-70`}
      >
        <span className="font-display text-[2.5rem] leading-none">9</span>
        <span className="text-body font-bold">{pending ? "Stopping…" : "Try stop signal"}</span>
        <span className="font-devanagari text-caption text-laal/80" lang="hi">
          रुको
        </span>
      </PressSpring>
      {!reduced ? (
        <span
          className="anim-safety-ring pointer-events-none mt-4 block min-h-2 rounded-tile border border-white/30"
          aria-hidden
        />
      ) : null}
      <p className="mt-4 text-caption text-white/75">
        Records a test stop to our safety log. No call is placed and no WhatsApp message is sent from this button.
      </p>
    </div>
  );
}

function lastMsAnnouncement(ms: number) {
  return `Last measured round trip ${ms} milliseconds. Budget under ${STOP_BUDGET_MS} milliseconds.`;
}