"use client";

import { useCallback, useRef, useState } from "react";

export function SignupOtpBoxes({
  value,
  onChange,
  label,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  disabled?: boolean;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const [focusIdx, setFocusIdx] = useState<number | null>(null);
  const chars = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  const write = useCallback(
    (next: string) => {
      onChange(next.replace(/\D/g, "").slice(0, 6));
    },
    [onChange],
  );

  return (
    <div className="min-w-0 w-full">
      <p className="text-caption font-bold text-ink-2" id="signup-otp-label">
        {label}
      </p>
      <div
        className="mt-2 grid w-full min-w-0 grid-cols-6 gap-1 sm:gap-1.5"
        role="group"
        aria-labelledby="signup-otp-label"
      >
        {chars.map((ch, i) => {
          const active = focusIdx === i;
          const filled = Boolean(ch);
          return (
            <div
              key={i}
              className={`relative flex min-h-14 min-w-0 items-center justify-center rounded-btn border-2 bg-sheet transition-shadow ${
                active ? "border-terracotta shadow-[0_0_0_3px_#FBEDE5]" : "border-rule"
              }`}
            >
              <input
                ref={(el) => {
                  refs.current[i] = el;
                }}
                disabled={disabled}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                aria-label={`Digit ${i + 1}`}
                value={ch}
                className="h-14 w-full min-w-0 bg-transparent text-center font-mono text-title tabular-nums text-ink focus-visible:outline-none"
                onPaste={(e) => {
                  e.preventDefault();
                  write(e.clipboardData.getData("text"));
                }}
                onChange={(e) => {
                  const digit = e.target.value.replace(/\D/g, "").slice(-1);
                  const next = `${value.slice(0, i)}${digit}${value.slice(i + 1)}`.replace(/\D/g, "").slice(0, 6);
                  onChange(next);
                  if (digit && refs.current[i + 1]) refs.current[i + 1]?.focus();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Backspace" && !chars[i] && refs.current[i - 1]) refs.current[i - 1]?.focus();
                }}
                onFocus={() => {
                  setFocusIdx(i);
                  refs.current[i]?.select();
                }}
                onBlur={() => setFocusIdx((prev) => (prev === i ? null : prev))}
              />
              {active && !filled ? (
                <span
                  className="pointer-events-none absolute inset-y-0 left-1/2 my-auto h-6 w-0.5 -translate-x-1/2 bg-terracotta motion-safe:animate-pulse"
                  aria-hidden
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}