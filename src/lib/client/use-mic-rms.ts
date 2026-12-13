"use client";

import { useEffect, useRef, useState } from "react";

const EMA_MS = 100;
const FPS = 30;

/** Smoothed 0–1 level for the call voice line (driven by sound activity bumps when STT holds the mic). */
export function useMicRmsLevel(active: boolean, soundTick: number): number {
  const [level, setLevel] = useState(0);
  const emaRef = useRef(0);
  const lastFrameRef = useRef(0);
  const lastBumpRef = useRef(0);

  useEffect(() => {
    if (soundTick > 0) lastBumpRef.current = performance.now();
  }, [soundTick]);

  useEffect(() => {
    if (!active) {
      emaRef.current = 0;
      const resetId = requestAnimationFrame(() => setLevel(0));
      return () => cancelAnimationFrame(resetId);
    }
    let raf = 0;
    const minInterval = 1000 / FPS;

    const loop = (now: number) => {
      if (now - lastFrameRef.current >= minInterval) {
        lastFrameRef.current = now;
        const sinceBump = now - lastBumpRef.current;
        const target = sinceBump < 180 ? 0.35 + Math.min(0.55, (180 - sinceBump) / 180) : 0.08;
        const alpha = Math.min(1, minInterval / EMA_MS);
        emaRef.current += (target - emaRef.current) * alpha;
        if (!active) emaRef.current *= 0.85;
        setLevel(emaRef.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  return level;
}