"use client";

import type { ReactNode } from "react";
import { DesktopNav, MobileNav } from "@/components/app-nav";
import { AppLogoutButton } from "@/components/app-logout-button";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Wordmark } from "@/components/brand/wordmark";
import { useI18n } from "@/components/i18n-provider";
import { isLatinMarketingUi } from "@/lib/i18n";

const paths = [
  { href: "/family", key: "nav.dashboard" as const },
  { href: "/family/whatsapp", key: "nav.whatsapp" as const },
  { href: "/family/schedule", key: "nav.schedule" as const },
  { href: "/family/settings", key: "nav.settings" as const },
];

export function FamilyChrome({ children }: { children: ReactNode }) {
  const { t, locale } = useI18n();
  const en = isLatinMarketingUi(locale);
  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--st-alabaster,#FAF7F2)] pb-24 text-[var(--st-ink,#1A1917)]">
      <header className="overflow-x-clip border-b border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)]/95 px-4 py-3 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl min-w-0 items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wordmark href="/family" variant="inline" size={26} latin={en ? "Sahara" : ""} />
            <span className="text-small font-medium text-[var(--st-grey,#5E5850)] md:hidden lg:inline">· {t("nav.familyTag")}</span>
          </div>
          <DesktopNav tabs={paths} rootHref="/family" label="Family navigation" />
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <AppLogoutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 py-6">{children}</div>
      <MobileNav tabs={paths} rootHref="/family" label="Family navigation" />
    </div>
  );
}