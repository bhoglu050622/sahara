"use client";

import { useEffect, useRef } from "react";

export const IN_VIEW_OBSERVER = {
  threshold: 0.35,
  rootMargin: "0px 0px -10% 0px",
} as const;

/** IntersectionObserver once: sets data-inview="true" on the observed element. */
export function useInView<T extends HTMLElement = HTMLElement>(options?: {
  threshold?: number;
  rootMargin?: string;
  disabled?: boolean;
}) {
  const ref = useRef<T | null>(null);
  const threshold = options?.threshold ?? IN_VIEW_OBSERVER.threshold;
  const rootMargin = options?.rootMargin ?? IN_VIEW_OBSERVER.rootMargin;

  useEffect(() => {
    if (options?.disabled) {
      if (ref.current) ref.current.dataset.inview = "true";
      return;
    }
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            el.dataset.inview = "true";
            obs.disconnect();
          }
        }
      },
      { threshold, rootMargin },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [options?.disabled, rootMargin, threshold]);

  return ref;
}