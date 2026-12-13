"use client";

import { useCallback, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";

const focusRing =
  "focus-visible:outline-none focus-visible:shadow-focus";

export function VerificationCells({
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const reduced = useReducedMotion();
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const clean = value.replace(/\D/g, "").slice(0, 6);
  const chars = Array.from({ length: 6 }, (_, i) => clean[i] ?? "");
  const focusIndex = Math.min(clean.length, 5);

  const write = useCallback(
    (next: string) => {
      const digits = next.replace(/\D/g, "").slice(0, 6);
      onChange(digits);
      if (digits.length === 6) onComplete?.(digits);
    },
    [onChange, onComplete],
  );

  useEffect(() => {
    if (disabled) return;
    refs.current[focusIndex]?.focus();
  }, [focusIndex, disabled]);

  const Wrapper = reduced ? "div" : motion.div;

  return (
    <Wrapper
      className="flex min-w-0 justify-between gap-1.5 sm:gap-2"
      role="group"
      aria-label="WhatsApp verification code"
      aria-invalid={invalid || undefined}
    >
      {chars.map((ch, i) => {
        const filled = Boolean(ch);
        const active = i === clean.length && clean.length < 6;
        const border = invalid
          ? "border-laal ring-[3px] ring-laal-50"
          : active || filled
            ? "border-terracotta ring-[3px] ring-terracotta-50"
            : "border-rule focus-within:border-terracotta focus-within:shadow-focus";
        return (
          <div
            key={i}
            className={`relative flex h-11 min-w-0 flex-1 items-center justify-center rounded-btn border-2 bg-sheet transition-shadow sm:h-12 ${border}`}
          >
            <input
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`Digit ${i + 1} of 6`}
              disabled={disabled}
              value={ch}
              maxLength={1}
              className={`h-full w-full bg-transparent text-center font-mono text-lg font-medium tabular-nums text-ink outline-none ${focusRing}`}
              onPaste={(e) => {
                e.preventDefault();
                write(e.clipboardData.getData("text"));
              }}
              onChange={(e) => {
                const digit = e.target.value.replace(/\D/g, "").slice(-1);
                const next = `${clean.slice(0, i)}${digit}${clean.slice(i + 1)}`
                  .replace(/\D/g, "")
                  .slice(0, 6);
                onChange(next);
                if (digit && i < 5) refs.current[i + 1]?.focus();
                if (next.length === 6) onComplete?.(next);
              }}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !chars[i] && i > 0) refs.current[i - 1]?.focus();
                if (e.key === "Enter" && clean.length === 6) onComplete?.(clean);
              }}
            />
          </div>
        );
      })}
    </Wrapper>
  );
}