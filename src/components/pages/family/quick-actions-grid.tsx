"use client";

import Link from "next/link";
import { Calendar, FileText, Phone, MessageCircle } from "lucide-react";
import { Reveal } from "@/components/ui/motion-primitives";

const ACTIONS = [
  { href: "/family/reports", label: "Add parent's report", sub: "Gemini care plan & schedule", Icon: FileText },
  { href: "/family/whatsapp", label: "AI Weekly WhatsApp", sub: "12-language family digest", Icon: MessageCircle },
  { href: "/family/schedule", label: "Schedule", sub: "Daily IST call times", Icon: Calendar },
  { href: "#", label: "Call Papa ji now", sub: "Indore · mobile", Icon: Phone, external: true },
] as const;

export function QuickActionsGrid({ telHref }: { telHref?: string }) {
  return (
    <Reveal>
      <section aria-labelledby="quick-actions-heading">
        <h2 id="quick-actions-heading" className="mb-4 font-display text-title font-semibold tracking-tight text-ink">
          Quick actions
        </h2>
        <ul className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {ACTIONS.map((a) => {
            const isCall = a.label === "Call Papa ji now";
            const href = isCall && telHref ? telHref : isCall ? undefined : a.href;
            const className =
              "group flex min-h-[6.5rem] min-w-0 flex-col rounded-card border border-rule bg-sheet p-5 shadow-[0_1px_0_rgb(28_24_19/0.04)] transition-all hover:border-terracotta/30 motion-safe:hover:-translate-y-0.5 hover:shadow-warm focus-visible:outline-none focus-visible:shadow-focus aria-disabled:pointer-events-none aria-disabled:opacity-50";
            const inner = (
              <>
                <div
                  className={`mb-3 flex size-11 items-center justify-center rounded-tile transition-colors ${
                    a.label === "Call Papa ji now"
                      ? "bg-neem-50 text-neem group-hover:bg-neem-50"
                      : "bg-paper-2 text-ink-2 group-hover:bg-terracotta-50 group-hover:text-terracotta"
                  }`}
                >
                  <a.Icon className="size-6" aria-hidden />
                </div>
                <span className="text-body font-bold text-ink">{a.label}</span>
                <span className="text-caption text-ink-3">{a.sub}</span>
              </>
            );
            return (
              <li key={a.label} className="min-w-0">
                {"external" in a && a.external ? (
                  <a
                    href={href ?? "#"}
                    className={className}
                    aria-disabled={!href}
                    onClick={!href ? (e) => e.preventDefault() : undefined}
                  >
                    {inner}
                  </a>
                ) : (
                  <Link href={href!} className={className}>
                    {inner}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </Reveal>
  );
}