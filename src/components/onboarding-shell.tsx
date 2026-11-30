"use client";

import { OnboardingForm } from "@/components/onboarding-form";
import { MarketingHeader } from "@/components/marketing-header";
import { useI18n } from "@/components/i18n-provider";
import type { User } from "@/lib/types";

export function OnboardingShell({ user }: { user: User }) {
  const { t, locale } = useI18n();
  return (
    <div className="min-h-screen bg-[#FAF6F1]">
      <MarketingHeader showAuth={false} />
      <main className="px-4 py-10">
        <h1 className={locale === "hi" ? "text-center font-[family-name:var(--font-mukta)] text-3xl font-semibold" : "text-center text-3xl font-semibold"}>
          {t("onboarding.title")}
        </h1>
        <p className="mt-2 text-center text-[#6B5C4E]">{t("onboarding.sub")}</p>
        <div className="mt-8">
          <OnboardingForm user={user} />
        </div>
      </main>
    </div>
  );
}