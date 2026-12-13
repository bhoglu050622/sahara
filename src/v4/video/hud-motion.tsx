"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const gpuStyle = { willChange: "opacity, transform" as const };

export function VideoHudMotionConfig({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function HudCrossfade({
  hudKey,
  children,
  className,
}: {
  hudKey: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={hudKey}
        className={className}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.24, ease: EASE_OUT }}
        style={gpuStyle}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function HudOverlay({
  visible,
  overlayKey,
  children,
  className,
}: {
  visible: boolean;
  overlayKey: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence initial={false}>
      {visible ? (
        <motion.div
          key={overlayKey}
          className={className}
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          style={gpuStyle}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function HudPill({ pillKey, children, className }: { pillKey: string; children: ReactNode; className?: string }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={pillKey}
        className={className}
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        style={{ ...gpuStyle, display: "inline-block" }}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

export function HudRepPulse({ rep, children, className }: { rep: number; children: ReactNode; className?: string }) {
  return (
    <motion.span
      key={rep}
      className={className}
      initial={{ opacity: 0.85, scale: 1 }}
      animate={{ opacity: 1, scale: [1, 1.12, 1] }}
      transition={{ duration: 0.38, ease: EASE_OUT }}
      style={{ ...gpuStyle, display: "inline-block" }}
    >
      {children}
    </motion.span>
  );
}