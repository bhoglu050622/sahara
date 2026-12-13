"use client";

import { useId } from "react";

/** Fixed paper grain for warm paper surfaces. */
export function PaperGrain() {
  const id = useId().replace(/:/g, "");
  return (
    <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.04]" aria-hidden>
      <svg className="h-full w-full">
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${id})`} />
      </svg>
    </div>
  );
}
