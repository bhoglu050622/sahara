"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { DesktopNav, MobileNav } from "@/components/app-nav";
import { AppLogoutButton } from "@/components/app-logout-button";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SandboxBanner } from "@/components/sandbox-banner";
import { useI18n } from "@/components/i18n-provider";

const paths = [
  { href: "/family", key: "nav.dashboard" as const },
  { href: "/family/whatsapp", key: "nav.whatsapp" as const },
  { href: "/family/schedule", key: "nav.schedule" as const },
  { href: "/family/settings", key: "nav.settings" as const },
];

export function FamilyChrome({ children }: { children: ReactNode }) {
  const { t, locale } = useI18n();
  return (
    <div className="min-h-screen pb-24">
      <SandboxBanner />
      <header className="border-b border-[#2A2118]/8 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <Link href="/family" className="flex items-center gap-2 text-xl font-semibold">
            <span className="grid size-8 place-items-center rounded-lg md:hidden lg:grid bg-[#0D7C66] font-[family-name:var(--font-mukta)] text-base font-semibold text-white" aria-hidden>स</span>
            {locale === "en" ? t("common.brand") : t("common.brandHi")} <span className="text-sm font-medium text-[#6B5C4E] md:hidden lg:inline">· {t("nav.familyTag")}</span>
          </Link>
          <DesktopNav tabs={paths} rootHref="/family" label="Family navigation" />
          <div className="flex items-center gap-2">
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