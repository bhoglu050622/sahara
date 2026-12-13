import Link from "next/link";
import { Languages, PhoneCall, ShieldCheck, type LucideIcon } from "lucide-react";
import { ST, focusRing } from "@/components/pages/landing/shared";

type LoopStep = { icon: LucideIcon; title: string; body: string };

const STEPS: readonly LoopStep[] = [
  {
    icon: PhoneCall,
    title: "1. Calls on any phone or browser",
    body: "Nothing new for Papa ji to learn — it works on a basic keypad phone or as a live video call.",
  },
  {
    icon: Languages,
    title: "2. Speaks & switches any language mid-call",
    body: "Start in Hindi, switch to Tamil or English mid-sentence — Sahara follows naturally.",
  },
  {
    icon: ShieldCheck,
    title: "3. Instant safety stop + WhatsApp to family",
    body: "Tap Stop, press 9, or say “ruko / dard / stop” for a <50 ms audio cut and an instant alert to Rohit.",
  },
];

/** The loop in three steps (Stitch outlined cards). */
export function LoopProof() {
  return (
    <section id="how-it-works" aria-label="How one session works" className="scroll-mt-24">
      <div className="mx-auto min-w-0 max-w-[1280px] px-4 py-12 sm:px-8 md:py-16">
        <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
          {STEPS.map((step) => (
            <article key={step.title} className={`${ST.cardMd} flex min-w-0 flex-col gap-3 p-6`}>
              <span
                className="flex size-12 items-center justify-center rounded-full bg-[var(--st-terracotta-soft,#FFEDE8)] text-[var(--st-terracotta-deep,#B34120)]"
                aria-hidden
              >
                <step.icon className="size-6" />
              </span>
              <h2 className={`text-[20px] font-semibold leading-7 ${ST.ink}`}>{step.title}</h2>
              <p className={`text-[15px] leading-6 ${ST.grey}`}>{step.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Quiet editorial footer — keeps sign-in, family and safety routes one tap away. */
export function LandingFooter() {
  const links = [
    { href: "/app/video-call", label: "Live Coach" },
    { href: "/family/whatsapp", label: "Family Updates" },
    { href: "/safety", label: "Safety" },
    { href: "/login", label: "Sign in" },
  ];
  return (
    <footer className="border-t border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)]">
      <div className="mx-auto flex min-w-0 max-w-[1280px] flex-col gap-4 px-4 py-8 sm:px-8 md:flex-row md:items-center md:justify-between">
        <p className={`${ST.serif} text-[22px] font-semibold ${ST.ink}`}>
          Sahara{" "}
          <span lang="hi" className={`${ST.indic} text-[17px] font-medium ${ST.grey}`}>
            · सहारा
          </span>
        </p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={`${focusRing()} inline-flex min-h-12 items-center text-[15px] font-medium ${ST.grey} hover:text-[var(--st-ink,#1A1917)]`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className={`mx-auto max-w-[1280px] border-t border-[var(--st-sand,#E6DDD2)] px-4 py-5 text-[13px] leading-[18px] sm:px-8 ${ST.grey}`}>
        Exercise companion, not a doctor. In an emergency, call 112. © 2026 Sahara.
      </p>
    </footer>
  );
}
