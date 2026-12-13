"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { CalendarDays, FileText, Menu, MessageCircle, Plug, Settings, Sun, Video, X } from "lucide-react";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { PaperGrain } from "@/components/hydrogen/paper-grain";
import { ShellControls } from "@/components/hydrogen/shell-controls";
import { PageTransition } from "@/components/ui/motion-primitives";

const destinations = [
  { href: "/family", label: "Overview", icon: Sun },
  { href: "/family/reports", label: "Parent's Report", icon: FileText },
  { href: "/family/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/family/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { href: "/family/settings", label: "Settings", icon: Settings },
  { href: "/family/settings/integrations", label: "Integrations", icon: Plug },
  { href: "/app/video-call", label: "Video call", icon: Video },
];

function FamilyNavigation({ close }: { close?: () => void }) {
  const path = usePathname();
  return (
    <>
      <nav aria-label="Family navigation" className="flex-1 space-y-1 px-3 py-5">
        {destinations.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={close}
            aria-current={path === href ? "page" : undefined}
            className={`flex min-h-12 items-center gap-3 rounded-tile px-3 text-small transition-colors duration-[240ms] ${
              path === href ? "bg-[var(--st-terracotta-soft,#FFEDE8)] font-bold text-[var(--st-terracotta-deep,#B34120)]" : "text-[var(--st-grey,#5E5850)] hover:bg-[var(--st-stone,#F2ECE3)] hover:text-[var(--st-ink,#1A1917)]"
            }`}
          >
            <Icon aria-hidden size={21} strokeWidth={1.8} />
            {label}
          </Link>
        ))}
      </nav>
      <div className="space-y-3 border-t border-[var(--st-sand,#E6DDD2)] p-4">
        <Link href="/family/settings" onClick={close} className="flex items-center gap-3 rounded-tile p-2 hover:bg-[var(--st-stone,#F2ECE3)]">
          <Image src="/v4-media/rohit-bengaluru-whatsapp.png" alt="" width={44} height={44}
            className="size-11 rounded-full border border-[var(--st-sand,#E6DDD2)] object-cover object-top" />
          <span className="text-small font-bold">
            Rohit Prasad
            <span className="block text-caption font-normal text-[var(--st-grey,#5E5850)]">Bengaluru</span>
          </span>
        </Link>
        <ShellControls />
      </div>
    </>
  );
}

function FamilyDrawer() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger aria-label="Open family navigation" className="grid size-11 shrink-0 place-items-center rounded-btn border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] lg:hidden">
        <Menu aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/35 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-y-0 left-0 z-50 flex w-[min(19rem,90vw)] flex-col overflow-y-auto bg-[var(--st-card,#FFFFFF)] pb-[env(safe-area-inset-bottom)] shadow-warm transition-transform duration-[240ms] ease-out data-ending-style:-translate-x-full data-starting-style:-translate-x-full">
          <div className="flex min-h-18 items-center justify-between border-b border-[var(--st-sand,#E6DDD2)] px-4">
            <Dialog.Title className="font-display text-title font-semibold">Family</Dialog.Title>
            <Dialog.Close aria-label="Close navigation" className="grid size-11 place-items-center rounded-btn hover:bg-[var(--st-stone,#F2ECE3)]">
              <X aria-hidden />
            </Dialog.Close>
          </div>
          <FamilyNavigation close={() => setOpen(false)} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function FamilyShell({ children, date }: { children: ReactNode; date: string }) {
  const path = usePathname();
  return (
    <div className="isolate flex min-h-dvh bg-[var(--st-alabaster,#FAF7F2)] text-[var(--st-ink,#1A1917)]">
      <PaperGrain />
      <aside className="sticky top-0 z-20 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto border-e border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] lg:flex">
        <div className="flex min-h-18 items-center border-b border-[var(--st-sand,#E6DDD2)] px-5">
          <SaharaBrandMark />
        </div>
        <FamilyNavigation />
      </aside>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)]">
          <div className="mx-auto flex min-h-18 max-w-[1240px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <FamilyDrawer />
            <div className="min-w-0 flex-1">
              <div className="lg:hidden"><SaharaBrandMark /></div>
              <div className="hidden lg:block">
                <p className="text-[26px] font-semibold leading-tight" style={{ fontFamily: "var(--st-font-serif,'Playfair Display'),Georgia,serif" }}>Good morning, Rohit</p>
                <p className="text-caption text-[var(--st-grey,#5E5850)]">{date}</p>
              </div>
            </div>
            <Link href="/family/whatsapp" aria-label="WhatsApp updates" className="hidden size-11 place-items-center rounded-btn border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] hover:bg-[var(--st-stone,#F2ECE3)] sm:grid">
              <MessageCircle aria-hidden size={20} />
            </Link>
            <Link href="/app/video-call" aria-label="Video call" className="sahara-btn inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-btn bg-[var(--st-terracotta-deep,#B34120)] px-2 text-small font-bold text-white hover:bg-[#93361A] sm:px-4">
              <Video aria-hidden size={20} /><span className="hidden sm:inline">Video</span>
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[1240px] flex-1 px-4 py-6 sm:px-6 lg:p-8">
          <PageTransition key={path}>{children}</PageTransition>
        </main>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--st-sand,#E6DDD2)] px-4 py-4 text-caption text-[var(--st-grey,#5E5850)] lg:px-8">
          <SaharaBrandMark />
          <span>Exercise companion, not a doctor · <span lang="hi">डॉक्टर नहीं</span></span>
          <Link className="inline-flex min-h-11 items-center font-bold text-[var(--st-terracotta-deep,#B34120)] hover:underline" href="/safety">Safety</Link>
        </footer>
      </div>
    </div>
  );
}
