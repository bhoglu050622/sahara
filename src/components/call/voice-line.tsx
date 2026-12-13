"use client";

import { useEffect, useMemo, useRef } from "react";
import { useReducedMotion } from "@/lib/client/use-reduced-motion";
import { cn } from "@/lib/utils";

const POINTS = 48;

function buildPolyline(level: number, phase: number): string {
  const mid = 24;
  const amp = 6 * Math.min(1, Math.max(0, level));
  const coords: string[] = [];
  for (let i = 0; i < POINTS; i++) {
    const x = (i / (POINTS - 1)) * 100;
    const w = Math.sin((i / POINTS) * Math.PI * 2 + phase) * amp * (0.4 + level * 0.6);
    const y = mid + w;
    coords.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return coords.join(" ");
}

export function VoiceLine({
  level,
  className,
  label,
}: {
  level: number;
  className?: string;
  label?: string;
}) {
  const reduced = useReducedMotion();
  const phaseRef = useRef(0);
  const pathRef = useRef<SVGPolylineElement>(null);
  const lastDrawRef = useRef(0);

  const flatPoints = useMemo(() => buildPolyline(0, 0), []);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const minInterval = 1000 / 30;
    const tick = (now: number) => {
      if (now - lastDrawRef.current >= minInterval) {
        lastDrawRef.current = now;
        phaseRef.current += 0.15;
        const pts = buildPolyline(level, phaseRef.current);
        pathRef.current?.setAttribute("points", pts);
      }
      if (document.visibilityState !== "hidden") raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [level, reduced]);

  if (reduced) {
    return (
      <div className={cn("space-y-1", className)}>
        <svg viewBox="0 0 100 48" className="h-8 w-full" aria-hidden>
          <polyline
            points={flatPoints}
            fill="none"
            stroke="var(--color-neem-300)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {label ? <p className="text-center text-sm text-call-text-2">{label}</p> : null}
      </div>
    );
  }

  return (
    <svg viewBox="0 0 100 48" className={cn("h-8 w-full", className)} aria-hidden>
      <polyline
        ref={pathRef}
        points={buildPolyline(level, 0)}
        fill="none"
        stroke="var(--color-neem-300)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function ListeningRing({
  level,
  active,
  className,
}: {
  level: number;
  active: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const width = reduced ? 4 : 2 + level * 6;
  return (
    <span
      className={cn(
        "inline-grid size-10 place-items-center rounded-full border-neem-300/80 text-neem-300",
        className,
      )}
      style={{ borderWidth: `${Math.min(8, Math.max(2, width))}px` }}
      aria-hidden
    >
      <span className={cn("size-3 rounded-full bg-neem-300/40", active && !reduced && "opacity-100")} />
    </span>
  );
}