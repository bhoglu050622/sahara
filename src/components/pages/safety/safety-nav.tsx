"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { PressSpring } from "@/components/ui/motion-primitives";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { SAFETY_NAV, safetyFocusRing } from "@/components/pages/safety/safety-shared";

export function SafetyNav() {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-rule/60 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1240px] min-w-0 items-center justify-between gap-3 px-4 sm:px-6">
        <SaharaBrandMark href="/" />
        <nav aria-label="Main" className="hidden items-center gap-5 lg:flex">
          {SAFETY_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.current ? "page" : undefined}
              className={`${safetyFocusRing()} inline-flex min-h-11 items-center px-1 text-body font-medium transition-colors ${
                item.current ? "text-ink" : "text-ink-2 hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <Link
            href="/login"
            className={`${safetyFocusRing()} hidden min-h-11 items-center px-3 text-body font-medium text-ink-2 hover:text-ink sm:inline-flex`}
          >
            Sign in
          </Link>
          <Link
            href="/app/video-call"
            className={`${safetyFocusRing()} inline-flex min-h-11 items-center whitespace-nowrap rounded-btn bg-terracotta px-4 text-body font-bold text-sheet hover:bg-terracotta-dark`}
          >
            Start session
          </Link>
          <PressSpring
            type="button"
            className={`${safetyFocusRing()} inline-flex min-h-11 min-w-11 items-center justify-center rounded-btn border border-rule bg-sheet text-ink lg:hidden`}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
          </PressSpring>
        </div>
      </div>
      {open ? (
        <nav
          id={panelId}
          aria-label="Mobile main"
          className="border-t border-rule bg-paper px-4 py-4 lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {SAFETY_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={item.current ? "page" : undefined}
                  className={`${safetyFocusRing()} flex min-h-11 items-center rounded-tile px-3 text-body font-medium hover:bg-paper-2 ${
                    item.current ? "text-ink" : "text-ink-2 hover:text-ink"
                  }`}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="mt-2 border-t border-rule pt-2">
              <Link
                href="/login"
                className={`${safetyFocusRing()} flex min-h-11 items-center rounded-tile px-3 text-body font-medium text-ink`}
                onClick={() => setOpen(false)}
              >
                Sign in
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}