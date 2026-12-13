"use client";

import type { ReactNode } from "react";
import { DesktopNav, MobileNav } from "@/components/app-nav";
import { AppLogoutButton } from "@/components/app-logout-button";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Wordmark } from "@/components/brand/wordmark";
import { useI18n } from "@/components/i18n-provider";
import { isLatinMarketingUi } from "@/lib/i18n";

const paths = [
  { href: "/elder", key: "nav.home" as const },
  { href: "/elder/session", key: "nav.exercise" as const },
  { href: "/elder/history", key: "nav.history" as const },
  { href: "/elder/profile", key: "nav.profile" as const },
];

export function ElderChrome({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const en = isLatinMarketingUi(locale);
  return (
    <div className="min-h-screen bg-paper pb-24 text-ink">
      <header className="overflow-x-clip border-b border-rule bg-sheet px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <Wordmark href="/elder" variant="inline" size={26} latin={en ? "Sahara" : ""} />
          <DesktopNav tabs={paths} rootHref="/elder" label="Elder navigation" />
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <AppLogoutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 py-6">{children}</div>
      <MobileNav tabs={paths} rootHref="/elder" label="Elder navigation" />
    </div>
  );
}