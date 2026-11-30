"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { DesktopNav, MobileNav } from "@/components/app-nav";
import { AppLogoutButton } from "@/components/app-logout-button";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SandboxBanner } from "@/components/sandbox-banner";
import { useI18n } from "@/components/i18n-provider";

const paths = [
  { href: "/elder", key: "nav.home" as const },
  { href: "/elder/session", key: "nav.exercise" as const },
  { href: "/elder/history", key: "nav.history" as const },
  { href: "/elder/profile", key: "nav.profile" as const },
];

export function ElderChrome({ children }: { children: ReactNode }) {
  const { t, locale } = useI18n();
  return (
    <div className="min-h-screen pb-24">
      <SandboxBanner />
      <header className="border-b border-[#2A2118]/8 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <Link href="/elder" className="flex items-center gap-2 font-[family-name:var(--font-mukta)] text-xl font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-[#0D7C66] font-[family-name:var(--font-mukta)] text-base font-semibold text-white" aria-hidden>स</span>
            {locale === "en" ? t("common.brand") : t("common.brandHi")}
          </Link>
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