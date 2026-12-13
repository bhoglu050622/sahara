"use client";

import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { V4_MEDIA } from "@/v4/contracts";
import { nextSpeakingState, type SpeakingState } from "@/v4/live/speaking";

/**
 * Speaking flag from live output amplitude with hysteresis (on >= 0.035, off after 320 ms below 0.012),
 * so the avatar does not flicker between words. Pass a level getter (e.g. PcmPlayer.level).
 */
export function useAmplitudeSpeaking(getLevel: (() => number) | null, paused: boolean): boolean {
  const [speaking, setSpeaking] = useState(false);
  const stateRef = useRef<SpeakingState>({ speaking: false, quietSince: null });
  useEffect(() => {
    if (!getLevel || paused) {
      stateRef.current = { speaking: false, quietSince: null };
      return;
    }
    let raf = 0;
    const tick = () => {
      const next = nextSpeakingState(stateRef.current, getLevel(), performance.now());
      if (next.speaking !== stateRef.current.speaking) setSpeaking(next.speaking);
      stateRef.current = next;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [getLevel, paused]);
  return speaking && !paused && !!getLevel;
}

export function CompanionAvatar({
  speaking: speakingProp,
  getLevel,
  idleVideoRef,
  speakingVideoRef,
  paused,
}: {
  /** Explicit flag (already hysteresis-smoothed, e.g. useLiveCoach().speaking). */
  speaking?: boolean;
  /** Or a live amplitude getter; the avatar smooths it itself. */
  getLevel?: () => number;
  idleVideoRef: RefObject<HTMLVideoElement | null>;
  speakingVideoRef: RefObject<HTMLVideoElement | null>;
  paused: boolean;
}) {
  const [useFallback, setUseFallback] = useState(false);
  const fromLevel = useAmplitudeSpeaking(getLevel ?? null, paused);
  const speaking = !paused && (speakingProp ?? fromLevel);

  const onCompanionError = useCallback(() => {
    setUseFallback(true);
  }, []);

  useEffect(() => {
    const idle = idleVideoRef.current;
    const talk = speakingVideoRef.current;
    if (!idle || !talk || paused) return;
    if (speaking) {
      idle.pause();
      void talk.play().catch(() => undefined);
    } else {
      talk.pause();
      void idle.play().catch(() => undefined);
    }
  }, [idleVideoRef, paused, speaking, speakingVideoRef]);

  if (useFallback) {
    return (
      <div className="overflow-hidden rounded-2xl border border-[#E2D8C8] bg-black shadow-md">
        <video
          poster={V4_MEDIA.heroMotion.poster}
          src={V4_MEDIA.heroMotion.src}
          muted
          playsInline
          loop
          autoPlay={!paused}
          className="aspect-video w-full object-cover"
          aria-label={V4_MEDIA.heroMotion.alt}
        />
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E2D8C8] bg-black shadow-md">
      <div className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/55 to-transparent px-3 py-2">
        <p className="text-xs font-semibold tracking-wide text-white/95">Sahara Companion · Live</p>
      </div>
      <div className="relative aspect-video w-full">
        <motion.video
          ref={idleVideoRef}
          poster={V4_MEDIA.companionIdle.poster}
          src={V4_MEDIA.companionIdle.src}
          muted
          playsInline
          loop
          autoPlay={!paused && !speaking}
          onError={onCompanionError}
          className="absolute inset-0 h-full w-full object-cover"
          animate={{ opacity: speaking ? 0 : 1 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden={speaking}
        />
        <motion.video
          ref={speakingVideoRef}
          poster={V4_MEDIA.companionSpeaking.poster}
          src={V4_MEDIA.companionSpeaking.src}
          muted
          playsInline
          loop
          autoPlay={!paused && speaking}
          onError={onCompanionError}
          className="absolute inset-0 h-full w-full object-cover"
          animate={{ opacity: speaking ? 1 : 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden={!speaking}
        />
      </div>
    </div>
  );
}
