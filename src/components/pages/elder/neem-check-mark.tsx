"use client";

import { motion, useReducedMotion } from "motion/react";

const ease = [0.22, 1, 0.36, 1] as const;

type Props = {
  className?: string;
  /** Accessible label when the mark means success */
  label?: string;
};

/** Neem-green check with a short draw animation (respects reduced motion). */
export function NeemCheckMark({ className = "", label }: Props) {
  const reduced = useReducedMotion();
  return (
    <svg
      className={className}
      width="56"
      height="56"
      viewBox="0 0 56 56"
      fill="none"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <motion.circle
        cx="28"
        cy="28"
        r="26"
        stroke="currentColor"
        strokeWidth="2.5"
        className="text-neem/25"
        initial={reduced ? false : { pathLength: 0, opacity: 0.6 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: reduced ? 0 : 0.45, ease }}
      />
      <motion.path
        d="M17 29.5 24.5 37 39 21"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-neem"
        fill="none"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: reduced ? 0 : 0.35, delay: reduced ? 0 : 0.2, ease }}
      />
    </svg>
  );
}