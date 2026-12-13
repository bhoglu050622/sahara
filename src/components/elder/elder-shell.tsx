"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, History, House, PersonStanding, UserRound } from "lucide-react";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { PaperGrain } from "@/components/hydrogen/paper-grain";
import { ShellControls } from "@/components/hydrogen/shell-controls";
import { PageTransition } from "@/components/ui/motion-primitives";
import { useI18n } from "@/components/i18n-provider";

const destinations = [
  { href: "/elder", key: "nav.home", en: "Home", icon: House },
  { href: "/elder/session", key: "nav.exercise", en: "Session", icon: PersonStanding },
  { href: "/elder/history", key: "nav.history", en: "History", icon: History },
  { href: "/elder/profile", key: "nav.profile", en: "Profile", icon: UserRound },
  { href: "/elder/sos", en: "SOS", icon: CircleHelp },
] as const;

export function ElderShell({ children, date }: { children: ReactNode; date: string }) {
  const path = usePathname();
  const { pick, t } = useI18n();
  const immediate = path === "/elder/sos" || path === "/elder/session";
  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-paper text-elder text-ink [&>header_a]:min-h-14 [&>footer_a]:min-h-14">
      <PaperGrain />
      <header className="relative border-b border-rule bg-sheet">
        <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-x-4 px-4 py-2">
          <SaharaBrandMark href="/elder" />
          <ShellControls elder />
        </div>
      </header>
      <main className="relative mx-auto w-full min-w-0 max-w-[960px] flex-1 px-4 py-6 [overflow-wrap:anywhere] sm:px-8 [&_:focus]:scroll-mb-[var(--elder-nav-height)]">
        {path === "/elder" && (
          <div className="mx-auto mb-6 max-w-[560px]">
            <p lang="hi" className="text-ink-2">{date}</p>
            <h1 className="font-display text-[clamp(2.25rem,8vw,3.5rem)] font-semibold leading-snug">
              {pick("Hello, Papa ji", "नमस्ते, पापा जी")}
            </h1>
          </div>
        )}
        {immediate ? children : <PageTransition key={path}>{children}</PageTransition>}
      </main>
      <footer className="relative mx-auto flex max-w-[960px] flex-wrap items-center justify-center gap-x-6 px-4 pb-6 text-center text-ink-2">
        <SaharaBrandMark href="/elder" />
        <span><span lang="en">Exercise companion, not a doctor</span> · <span lang="hi">डॉक्टर नहीं</span></span>
      </footer>
      <nav
        aria-label={pick("Elder navigation", "मुख्य मेन्यू")}
        className="sticky bottom-0 z-20 border-t border-rule bg-sheet pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgba(92,52,20,.25)]"
      >
        <div className="mx-auto grid max-w-[760px] grid-cols-5 px-1 py-2">
          {destinations.map(item => {
            const active = item.href === path;
            const label = "key" in item ? pick(item.en, t(item.key)) : pick("SOS", "मदद");
            const sos = item.en === "SOS";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[71px] min-w-14 flex-col items-center justify-center gap-1 rounded-tile text-center font-semibold leading-tight [overflow-wrap:anywhere] transition-colors ${
                  sos ? "text-laal-dark hover:bg-laal-50" : "hover:bg-paper-2"
                } ${active ? (sos ? "bg-laal-50 ring-2 ring-inset ring-laal" : "bg-terracotta-50 text-terracotta-dark ring-2 ring-inset ring-terracotta") : ""}`}
              >
                <item.icon size={26} aria-hidden strokeWidth={active ? 2.5 : 2} />
                {item.en === "Profile" ? (
                  <>
                    <span className="min-[400px]:hidden">{pick("Me", "आप")}<span className="sr-only"> · {label}</span></span>
                    <span className="hidden min-[400px]:inline">{label}</span>
                  </>
                ) : label}
                {label !== item.en && <span lang="en" className="sr-only"> · {item.en}</span>}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
