"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarHeart, CirclePlay, House, MessageCircle, PhoneCall, UserRoundCog } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProviderStatus } from "@/lib/types";
import { ProviderEventLogDrawer } from "@/components/provider-event-log";

const NAV = [
  { href: "/", hi: "घर", en: "Home", icon: House },
  { href: "/tour", hi: "टूर", en: "Tour", icon: CirclePlay },
  { href: "/setup", hi: "सेटअप", en: "Setup", icon: UserRoundCog },
  { href: "/call", hi: "कॉल", en: "Call", icon: PhoneCall },
  { href: "/whatsapp", hi: "व्हाट्सऐप", en: "WhatsApp", icon: MessageCircle },
  { href: "/dashboard", hi: "डैशबोर्ड", en: "Dashboard", icon: CalendarHeart },
];

function DemoBadge() {
  const [providers, setProviders] = useState<ProviderStatus[] | null>(null);
  const [open, setOpen] = useState(false);
  const [wireOpen, setWireOpen] = useState(false);

  useEffect(() => {
    fetch("/api/providers")
      .then((r) => r.json())
      .then((d) => setProviders(d.providers))
      .catch(() => setProviders(null));
  }, []);

  if (!providers) return null;
  const demo = providers.filter((p) => p.demo);
  const allLive = demo.length === 0;

  return (
  <>
    <ProviderEventLogDrawer open={wireOpen} onClose={() => setWireOpen(false)} />
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ring-1 transition-colors",
          allLive ? "bg-emerald-100 text-emerald-900 ring-emerald-300" : "bg-amber-100 text-amber-950 ring-amber-300 hover:bg-amber-200",
        )}
        aria-expanded={open}
      >
        {allLive ? "Live providers" : "Demo mode: key not set"}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl bg-card p-4 text-sm shadow-xl ring-1 ring-border">
          <p className="mb-2 font-semibold">Services · सेवाएँ</p>
          <ul className="space-y-2">
            {providers.map((p) => (
              <li key={p.kind} className="flex items-start justify-between gap-3">
                <span>
                  {p.label}
                  {p.demo && <span className="block text-xs text-muted-foreground">Set {p.envVars.join(", ")}</span>}
                </span>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", p.demo ? "bg-amber-100 text-amber-950" : "bg-emerald-100 text-emerald-900")}>
                  {p.demo ? "Mock" : p.provider}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">Copy .env.example to .env and restart to use real services.</p>
          <button
            type="button"
            className="mt-3 w-full rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            onClick={() => {
              setOpen(false);
              setWireOpen(true);
            }}
          >
            Open Provider Event Log · वायर लॉग
          </button>
        </div>
      )}
    </div>
  </>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-2" aria-label="Sahara home">
            <span className="grid size-10 place-items-center rounded-2xl bg-primary text-xl font-bold text-primary-foreground">स</span>
            <span className="leading-tight">
              <span className="block text-xl font-bold tracking-tight">Sahara</span>
              <span className="hidden text-xs text-muted-foreground sm:block">सहारा · voice exercise companion</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  isActive(n.href) ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {n.en} <span className="hidden text-xs opacity-80 lg:inline">· {n.hi}</span>
              </Link>
            ))}
          </nav>
          <DemoBadge />
        </div>
      </header>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="Main mobile"
      >
        {NAV.map((n) => {
          const Icon = n.icon;
          return (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 text-[0.7rem] font-medium",
                isActive(n.href) ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-6" aria-hidden />
              <span>{n.en}</span>
              <span className="text-[0.7rem] opacity-80">{n.hi}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
