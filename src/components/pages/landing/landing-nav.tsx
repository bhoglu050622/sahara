"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { Menu, Phone, Sunrise, X } from "lucide-react";
import { LANDING_NAV, ST, focusRing } from "@/components/pages/landing/shared";

export function SaharaWordmark({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      aria-label="Sahara · सहारा"
      className={`${focusRing()} inline-flex min-h-12 shrink-0 items-center gap-2.5 rounded-full ${ST.ink}`}
    >
      <span
        className="flex size-9 items-center justify-center rounded-full border border-[var(--st-terracotta,#D95D39)] bg-[var(--st-terracotta-soft,#FFEDE8)] text-[var(--st-terracotta-deep,#B34120)]"
        aria-hidden
      >
        <Sunrise className="size-5" />
      </span>
      <span className={`${ST.serif} text-[26px] font-semibold leading-[34px]`} lang="en">
        Sahara
      </span>
    </Link>
  );
}

/** Stitch warm-editorial top nav — shared by the landing page and /safety. */
export function LandingNav({ current, brandHref = "/" }: { current?: (typeof LANDING_NAV)[number]["href"]; brandHref?: string }) {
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
    <header className="sticky top-0 z-50 border-b border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-20 min-w-0 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-8">
        <SaharaWordmark href={brandHref} />
        <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
          {LANDING_NAV.map((item) => {
            const active = item.href === current;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`${focusRing()} inline-flex min-h-12 items-center text-[15px] font-semibold leading-5 transition-colors duration-150 ${
                  active
                    ? "text-[var(--st-terracotta-deep,#B34120)]"
                    : "text-[var(--st-grey,#5E5850)] hover:text-[var(--st-ink,#1A1917)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <Link
            href="/login"
            className={`${focusRing()} hidden min-h-12 items-center px-3 text-[15px] font-semibold text-[var(--st-grey,#5E5850)] hover:text-[var(--st-ink,#1A1917)] sm:inline-flex`}
          >
            Sign in
          </Link>
          <Link
            href="/app/video-call"
            className={`${focusRing()} ${ST.primaryBtn} !min-h-12 whitespace-nowrap !px-4 sm:!px-6`}
          >
            <Phone className="size-5 shrink-0" aria-hidden />
            <span className="hidden sm:inline">Start Voice Session</span>
            <span className="sm:hidden">Start</span>
          </Link>
          <button
            type="button"
            className={`${focusRing()} inline-flex size-12 items-center justify-center rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] ${ST.ink} lg:hidden`}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
          </button>
        </div>
      </div>
      {open ? (
        <nav
          id={panelId}
          aria-label="Mobile primary"
          className="border-t border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-4 py-4 lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {LANDING_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={item.href === current ? "page" : undefined}
                  className={`${focusRing()} flex min-h-14 items-center rounded-[12px] px-3 text-[17px] font-semibold ${ST.ink} hover:bg-[var(--st-stone,#F2ECE3)]`}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="mt-2 border-t border-[var(--st-sand,#E6DDD2)] pt-2">
              <Link
                href="/login"
                className={`${focusRing()} flex min-h-14 items-center rounded-[12px] px-3 text-[17px] font-semibold ${ST.grey}`}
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
