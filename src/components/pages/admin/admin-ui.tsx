"use client";

import type { ReactNode } from "react";
import { PressSpring } from "@/components/ui/motion-primitives";

export const adminFocus =
  "focus-visible:outline-none focus-visible:shadow-focus";

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen min-w-0 bg-paper text-ink">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")",
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function AdminCard({
  children,
  className = "",
  title,
  description,
  actions,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-card border border-rule bg-sheet p-4 shadow-warm sm:p-6 ${className}`}
    >
      {title || description || actions ? (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? (
              <h2 className="font-display text-title font-semibold tracking-tight text-ink">{title}</h2>
            ) : null}
            {description ? (
              <p className="mt-1 text-caption text-ink-3">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export function AdminPrimaryButton({
  children,
  className = "",
  ...props
}: React.ComponentProps<typeof PressSpring>) {
  return (
    <PressSpring
      className={`inline-flex min-h-11 items-center justify-center rounded-btn bg-terracotta px-5 py-2.5 text-body font-semibold text-white transition-colors hover:bg-terracotta-dark disabled:cursor-not-allowed disabled:opacity-60 ${adminFocus} ${className}`}
      {...props}
    >
      {children}
    </PressSpring>
  );
}

export function AdminGhostButton({
  children,
  className = "",
  ...props
}: React.ComponentProps<typeof PressSpring>) {
  return (
    <PressSpring
      className={`inline-flex min-h-11 items-center justify-center rounded-btn border border-rule bg-paper-2 px-4 py-2.5 text-body font-medium text-ink-2 transition-colors hover:border-ink-3 hover:bg-sheet disabled:opacity-60 ${adminFocus} ${className}`}
      {...props}
    >
      {children}
    </PressSpring>
  );
}

export function AdminFieldLabel({
  children,
  htmlFor,
}: {
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="block text-caption font-semibold text-ink-2">
      {children}
    </label>
  );
}

export function AdminInput({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`mt-2 w-full min-h-11 rounded-tile border border-rule bg-sheet px-3 py-2.5 text-body text-ink placeholder:text-ink-3 ${adminFocus} ${className}`}
      {...props}
    />
  );
}

export function AdminTextarea({
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`mt-2 w-full rounded-tile border border-rule bg-sheet px-3 py-2.5 font-mono text-caption text-ink placeholder:text-ink-3 ${adminFocus} ${className}`}
      {...props}
    />
  );
}

export function AdminSelect({
  className = "",
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`min-h-11 w-full rounded-tile border border-rule bg-sheet px-3 py-2 text-body text-ink ${adminFocus} ${className}`}
      {...props}
    />
  );
}

export function StatusBanner({
  message,
  tone = "neutral",
  live,
}: {
  message: string;
  tone?: "neutral" | "error" | "success";
  live?: boolean;
}) {
  if (!message) return null;
  const tones = {
    neutral: "border-rule bg-paper-2 text-ink",
    error: "border-laal/30 bg-laal-50 text-laal-dark",
    success: "border-neem/30 bg-neem-50 text-neem-700",
  };
  return (
    <div
      role="status"
      aria-live="polite"
      className={`mt-6 rounded-tile border px-4 py-3 text-body ${tones[tone]}`}
      data-fading={live ? "true" : undefined}
    >
      {message}
    </div>
  );
}

export function DataStack({
  title,
  headers,
  rows,
}: {
  title: string;
  headers: string[];
  rows: string[][];
}) {
  if (!rows.length) {
    return (
      <AdminCard title={title}>
        <p className="text-body text-ink-3">No rows.</p>
      </AdminCard>
    );
  }

  return (
    <div className="min-w-0 space-y-3">
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      <div className="hidden min-w-0 overflow-x-auto md:block">
        <table className="w-full min-w-0 table-fixed text-left text-body">
          <thead>
            <tr className="border-b border-rule">
              {headers.map((h) => (
                <th key={h} className="py-3 pr-2 text-caption font-semibold text-ink-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-rule/60">
                {row.map((cell, j) => (
                  <td key={j} className="break-all py-3 pr-2 font-mono text-caption text-ink-2">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((row, i) => (
          <li
            key={i}
            className="rounded-tile border border-rule bg-sheet p-4 shadow-warm"
          >
            <dl className="space-y-2">
              {headers.map((h, j) => (
                <div key={h} className="flex flex-wrap justify-between gap-2">
                  <dt className="text-caption font-semibold text-ink-3">{h}</dt>
                  <dd className="min-w-0 break-all text-right font-mono text-caption text-ink">
                    {row[j]}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}