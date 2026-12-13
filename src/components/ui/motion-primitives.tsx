"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  animate, motion, stagger, useAnimate, useInView, useReducedMotion, type HTMLMotionProps,
} from "motion/react";

type Block = { children: ReactNode; className?: string };
const ease = [0.22, 1, 0.36, 1] as const;
const press = { type: "spring", stiffness: 420, damping: 30, mass: 0.7 } as const;

// Start from keyframes after hydration: the server HTML stays visible without JS.
function Entrance({ children, className, scroll = false }: Block & { scroll?: boolean }) {
  const reduced = useReducedMotion();
  const [scope, play] = useAnimate<HTMLDivElement>();
  const ready = useInView(scope, { once: true, initial: !scroll });

  useEffect(() => {
    if (reduced || !ready) return;
    const animation = play(scope.current, {
      opacity: [0, 1], transform: [`translateY(${scroll ? 24 : 8}px)`, "none"],
    }, { ease, duration: scroll ? 0.6 : 0.28 });
    return () => animation.complete();
  }, [play, ready, reduced, scope, scroll]);

  return <div ref={scope} className={className}>{children}</div>;
}

export function PageTransition(props: Block) {
  return <Entrance {...props} />;
}

export function Reveal(props: Block) {
  return <Entrance {...props} scroll />;
}

export function StaggerList({ children, className }: Block) {
  const reduced = useReducedMotion();
  const [scope, play] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    if (reduced) return;
    const items = scope.current.querySelectorAll(":scope > [data-stagger-item]");
    if (!items.length) return;
    const animation = play(items, { opacity: [0, 1], transform: ["translateY(12px)", "none"] },
      { duration: 0.36, delay: stagger(0.08), ease });
    return () => animation.complete();
  }, [play, reduced, scope]);
  return <div ref={scope} className={className}>{children}</div>;
}

export function StaggerItem({ children, className }: Block) {
  return <div data-stagger-item="" className={className}>{children}</div>;
}

export function PressSpring({ type = "button", disabled, className = "", ...props }: HTMLMotionProps<"button">) {
  const reduced = useReducedMotion();
  return (
    <motion.button
      type={type}
      disabled={disabled}
      className={`min-h-11 min-w-11 ${className}`}
      {...props}
      whileTap={reduced || disabled ? undefined : { scale: 0.98 }}
      transition={press}
    />
  );
}

export function CountUp({ value, suffix = "", className }: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true });
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!visible || reduced) {
      node.textContent = `${value}${suffix}`;
      return;
    }
    const animation = animate(0, value, {
      duration: 0.8, ease,
      onUpdate: (n) => { node.textContent = `${Math.round(n)}${suffix}`; },
    });
    return () => animation.stop();
  }, [reduced, suffix, value, visible]);
  return (
    <span className={className}>
      <span className="sr-only">{value}{suffix}</span>
      <span ref={ref} aria-hidden="true" className="tabular-nums">{`${value}${suffix}`}</span>
    </span>
  );
}
