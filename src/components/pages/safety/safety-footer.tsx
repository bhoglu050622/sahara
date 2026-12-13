"use client";

import Link from "next/link";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { safetyFocusRing } from "@/components/pages/safety/safety-shared";

const FOOTER_COLS = [
  {
    title: "Product",
    links: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#video-companion", label: "Video Companion" },
      { href: "/#features", label: "Languages" },
    ],
  },
  {
    title: "Families",
    links: [
      { href: "/family", label: "Family dashboard" },
      { href: "/family/whatsapp", label: "WhatsApp log" },
      { href: "/family/schedule", label: "Schedule" },
    ],
  },
  {
    title: "Safety",
    links: [
      { href: "/safety#stop-nine", label: "Key 9 & Ruko" },
      { href: "/safety#privacy", label: "Privacy" },
      { href: "/safety#evidence", label: "Published eval" },
    ],
  },
] as const;

export function SafetySiteFooter() {
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-12">
        <div className="min-w-0 md:col-span-4">
          <SaharaBrandMark href="/" />
          <p className="font-devanagari mt-4 text-body text-ink-2">सहारा, so no one recovers alone.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/signup"
              className={`${safetyFocusRing()} inline-flex min-h-11 items-center rounded-btn bg-terracotta px-5 text-body font-bold text-sheet hover:bg-terracotta-dark`}
            >
              Get started
            </Link>
            <Link
              href="/"
              className={`${safetyFocusRing()} inline-flex min-h-11 items-center rounded-btn border border-rule bg-sheet px-5 text-body font-semibold text-ink hover:bg-paper-2`}
            >
              Home
            </Link>
          </div>
        </div>
        {FOOTER_COLS.map((col) => (
          <div key={col.title} className="min-w-0 md:col-span-2 md:col-start-auto">
            <p className="text-body font-bold text-ink">{col.title}</p>
            <ul className="mt-3 space-y-1">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className={`${safetyFocusRing()} inline-flex min-h-11 items-center text-body text-ink-2 hover:text-ink`}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mx-auto max-w-[1240px] border-t border-rule px-4 py-6 text-caption text-ink-3 sm:px-6">
        Exercise companion, not a doctor · डॉक्टर नहीं. In an emergency, call 112. © 2026 Sahara.
      </p>
    </footer>
  );
}