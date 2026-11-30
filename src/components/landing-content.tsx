"use client";

import { Phone, MessageCircle, ShieldAlert } from "lucide-react";
import { DemoEntryButtons } from "@/components/demo-entry-buttons";
import { MarketingHeader } from "@/components/marketing-header";
import { useI18n } from "@/components/i18n-provider";

export function LandingContent() {
  const { t, locale } = useI18n();
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto max-w-5xl px-4 py-10 md:py-16">
        <section className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#0D7C66]">{t("landing.regionTag")}</p>
            <h1
              className={
                locale === "hi"
                  ? "mt-3 font-[family-name:var(--font-mukta)] text-4xl font-bold leading-tight text-[#2A2118] md:text-5xl"
                  : "mt-3 text-4xl font-bold leading-tight text-[#2A2118] md:text-5xl"
              }
            >
              {t("landing.headline1")}
              <span className="block text-[#0D7C66]">{t("landing.headline2")}</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#5C4A3A]">{t("landing.body")}</p>
            <p className="mt-2 text-sm text-[#6B5C4E]">{t("landing.voiceNote")}</p>
            <div className="mt-8">
              <DemoEntryButtons />
            </div>
          </div>
          <div className="rounded-3xl border border-[#E8D8C4] bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <p className="text-sm font-medium text-[#6B5C4E]">{t("landing.todayTitle")}</p>
            <ul className="mt-4 space-y-4">
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-5 shrink-0 text-[#0D7C66]" aria-hidden />
                <span>
                  <strong className={locale === "hi" ? "font-[family-name:var(--font-mukta)]" : ""}>{t("landing.todayPhone")}</strong>
                  <span className="block text-sm text-[#6B5C4E]">{t("landing.todayPhoneSub")}</span>
                </span>
              </li>
              <li className="flex gap-3">
                <MessageCircle className="mt-0.5 size-5 shrink-0 text-[#128C7E]" aria-hidden />
                <span>
                  <strong>{t("landing.todayWa")}</strong>
                  <span className="block text-sm text-[#6B5C4E]">{t("landing.todayWaSub")}</span>
                </span>
              </li>
              <li className="flex gap-3">
                <ShieldAlert className="mt-0.5 size-5 shrink-0 text-[#B42318]" aria-hidden />
                <span>
                  <strong className="text-[#B42318]">{t("landing.todayRed")}</strong>
                  <span className="block text-sm text-[#6B5C4E]">{t("landing.todayRedSub")}</span>
                </span>
              </li>
            </ul>
            <p className="mt-6 border-t border-[#F0E6D8] pt-4 text-xs text-[#8A7968]">{t("landing.disclaimer")}</p>
          </div>
        </section>
      </main>
    </div>
  );
}