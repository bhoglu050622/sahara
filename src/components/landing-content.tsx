"use client";

import { Phone, ShieldAlert } from "lucide-react";
import { DemoEntryButtons } from "@/components/demo-entry-buttons";
import { MarketingHeader } from "@/components/marketing-header";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

/** What Taya ji actually hears, and the WhatsApp Rohit gets afterwards (same text the engine and summary produce). */
const SPOKEN = { roman: "Pehli kasrat: kursi se uthna-baithna.", deva: "पहली कसरत: कुर्सी से उठना-बैठना।" };
const COUNT = { roman: "Ek… do… teen…", deva: "एक… दो… तीन…" };
const SUMMARY = [
  "Taya ji ne aaj ka session kiya. 4 mein se 4 exercise.",
  "Dard pehle 'thoda', baad mein 'kam'.",
  "— Sahara (exercise coach, doctor nahi)",
];

export function LandingContent() {
  const { t, locale } = useI18n();
  const hi = locale === "hi";
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-12 md:px-8 md:py-16">
        <section className="grid w-full gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:items-center md:gap-16">
          <div>
            <h1
              className={cn(
                "text-[2.25rem] text-[#2A2118] md:text-[3rem]",
                hi
                  ? "font-[family-name:var(--font-mukta)] leading-[1.2] font-semibold"
                  : "leading-[1.08] font-medium tracking-[-0.02em]",
              )}
            >
              {t("landing.headline")}
            </h1>
            <p className={cn("mt-6 max-w-[34rem] text-lg leading-relaxed text-[#5C4A3A]", hi && "font-[family-name:var(--font-mukta)]")}>
              {t("landing.body")}
            </p>
            <div className="mt-8">
              <DemoEntryButtons />
            </div>
          </div>

          <CallPreview />
        </section>
      </main>
    </div>
  );
}

function CallPreview() {
  const { t, locale } = useI18n();
  const hi = locale === "hi";
  return (
    <figure className="relative" aria-label={t("landing.previewTitle")}>
      <div className="rounded-2xl border border-[#2A2118]/8 bg-white p-6 shadow-[0_8px_24px_rgba(42,33,24,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-[#6B5C4E]">
          <span className="flex items-center gap-2">
            <Phone className="size-4" strokeWidth={1.75} aria-hidden />
            <span className={cn(hi && "font-[family-name:var(--font-mukta)]")}>{t("landing.previewTitle")}</span>
          </span>
          <span className="tabular-nums">7:32 AM · 04:12</span>
        </div>

        <p className="mt-6 text-sm text-[#6B5C4E]">{t("landing.previewMeta")}</p>
        <p className="mt-2 text-xl leading-snug font-medium text-[#2A2118]">{SPOKEN.roman}</p>
        <p className="mt-1 font-[family-name:var(--font-mukta)] text-base text-[#6B5C4E]">{SPOKEN.deva}</p>

        <div className="mt-6 flex items-end gap-4 border-t border-[#2A2118]/8 pt-6">
          <span className="text-5xl leading-none font-medium text-[#0D7C66] tabular-nums">3</span>
          <span className="pb-1 text-sm text-[#6B5C4E]">{t("landing.previewRep")}</span>
          <span className="ml-auto pb-1 text-right">
            <span className="block text-base text-[#2A2118]">{COUNT.roman}</span>
            <span className="block font-[family-name:var(--font-mukta)] text-sm text-[#6B5C4E]">{COUNT.deva}</span>
          </span>
        </div>
        <div className="mt-4 h-1 rounded-full bg-[#2A2118]/8" aria-hidden>
          <div className="h-1 w-3/5 rounded-full bg-[#0D7C66]" />
        </div>
      </div>

      <div className="relative -mt-4 ml-8 rounded-xl border border-[#2A2118]/8 bg-[#d9fdd3] p-4 text-[15px] leading-relaxed text-[#1f2a1d] shadow-[0_8px_24px_rgba(42,33,24,0.06)] md:-mr-6 md:ml-16">
        <p className="mb-2 text-xs text-[#3d5a3a]">
          <span className={cn(hi && "font-[family-name:var(--font-mukta)]")}>{t("landing.previewWaTo")}</span>
          <span className="tabular-nums"> · 7:41 AM</span>
        </p>
        {SUMMARY.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>

      <figcaption className="mt-6 space-y-2 text-sm text-[#6B5C4E]">
        <span className={cn("flex items-start gap-2", hi && "font-[family-name:var(--font-mukta)]")}>
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#B42318]" strokeWidth={1.75} aria-hidden />
          {t("landing.previewSafety")}
        </span>
        <span className={cn("block pl-6 text-[#8A7968]", hi && "font-[family-name:var(--font-mukta)]")}>{t("landing.disclaimer")}</span>
      </figcaption>
    </figure>
  );
}
