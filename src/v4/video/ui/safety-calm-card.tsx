"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { BedDouble, CheckCheck, HeartPulse, Play } from "lucide-react";
import { CAST } from "@/v4/contracts";
import ui from "@/v4/video/ui/video-ui.module.css";

/** Calm takeover after STOP / PAIN: breathe, Rohit already alerted, one big Resume (and an optional rest & end). */
export function SafetyCalmCard({
  reason,
  stoppedAt,
  onResume,
  onEnd,
  children,
}: {
  reason: "stop" | "pain";
  stoppedAt: string;
  onResume: () => void;
  /** Optional "Rest & end session" option. */
  onEnd?: () => void;
  /** Optional follow-up (e.g. the pain check) shown above Resume. */
  children?: ReactNode;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  // On stacked (phone) layouts Papa ji may have scrolled down to the panel: bring the calm card into view.
  useEffect(() => {
    const el = layerRef.current;
    if (!el || el.getBoundingClientRect().top >= 0) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, []);
  const son = CAST.son.name.en;
  const message =
    reason === "pain"
      ? `Papa ji reported strong knee pain at ${stoppedAt}. Sahara stopped the exercise and is with him.`
      : `Papa ji pressed STOP at ${stoppedAt}. Exercise paused, Sahara is checking in calmly.`;

  return (
    <motion.div
      ref={layerRef}
      role="alertdialog"
      aria-labelledby="calm-title"
      aria-describedby="calm-sub"
      data-testid="safety-calm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className={ui.calmLayer}
    >
      <div className={ui.calmCard}>
        <div className={ui.calmTop}>
          <span className={ui.calmBadge}>
            <span className={ui.calmBadgeDot} aria-hidden />
            {reason === "pain" ? "Pain reported · Paused" : "Paused immediately"}
          </span>
          {stoppedAt ? <span className={ui.calmTime}>{stoppedAt}</span> : null}
        </div>

        <div className={ui.calmHeadRow}>
          <span className={ui.calmIcon}>
            <HeartPulse className="size-7" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 id="calm-title" className={ui.calmTitle}>
              Stopped. Rest now, Papa ji.
            </h2>
            <p id="calm-sub" className={ui.calmSub}>
              Breathe slowly. Nothing more until you are ready.
            </p>
            <p className={ui.calmHindi} lang="hi">
              आराम से साँस लीजिए।
            </p>
          </div>
        </div>

        <div className={ui.waCard} data-testid="rohit-alert-preview">
          <p className={ui.waHead}>
            <span className={ui.waLogo} aria-hidden>
              WA
            </span>
            {son} alerted on WhatsApp
          </p>
          <div className={ui.waBubble}>
            {message}
            <span className={ui.waMeta}>
              {stoppedAt} <CheckCheck className={ui.waTicks} aria-hidden />
            </span>
          </div>
          <p className={ui.waNote}>
            {son} Prasad ({CAST.son.city}) and {CAST.physio.name.en} see this right away.
          </p>
        </div>

        {children}

        <button type="button" onClick={onResume} data-testid="safety-resume" className={ui.resumeBtn}>
          <Play className="size-5" aria-hidden />
          I&apos;m okay — continue
        </button>
        {onEnd ? (
          <button
            type="button"
            onClick={onEnd}
            data-testid="safety-end"
            className={ui.resumeBtn}
            style={{
              background: "var(--st-card, #ffffff)",
              color: "var(--st-ink, #1a1917)",
              border: "1px solid var(--st-sand, #e6ddd2)",
            }}
          >
            <BedDouble className="size-5" aria-hidden />
            Rest &amp; end session
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}
