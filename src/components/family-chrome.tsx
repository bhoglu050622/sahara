"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const { t } = useI18n();
  const pathname = usePathname();
  return (
    <div className="min-h-screen pb-24">
      <SandboxBanner />
      <header className="border-b border-[#E8D8C4] bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <Link href="/family" className="text-xl font-bold text-[#0D7C66]">
            {t("common.brandHi")} <span className="text-sm font-medium text-[#6B5C4E]">· {t("nav.familyTag")}</span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <AppLogoutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 py-6">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8D8C4] bg-white px-2 py-2 md:hidden" aria-label="Family navigation">
        <ul className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {paths.map((tab) => (
            <li key={tab.href}>
              <Link
                href={tab.href}
                className={`flex min-h-14 flex-col items-center justify-center rounded-xl text-xs font-medium ${
                  pathname === tab.href || pathname.startsWith(tab.href)
                    ? "bg-[#F0FAF7] text-[#0D7C66]"
                    : "text-[#5C4A3A] hover:bg-[#F0FAF7]"
                }`}
              >
                <span>{t(tab.key)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}