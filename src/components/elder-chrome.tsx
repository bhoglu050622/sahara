"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const { t } = useI18n();
  const pathname = usePathname();
  return (
    <div className="min-h-screen pb-24">
      <SandboxBanner />
      <header className="border-b border-[#E8D8C4] bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <Link href="/elder" className="font-[family-name:var(--font-mukta)] text-xl font-bold text-[#0D7C66]">
            {t("common.brandHi")}
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <AppLogoutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 py-6">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8D8C4] bg-white px-2 py-2 md:hidden" aria-label="Elder navigation">
        <ul className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {paths.map((tab) => (
            <li key={tab.href}>
              <Link
                href={tab.href}
                className={`flex min-h-14 flex-col items-center justify-center rounded-xl text-xs font-medium ${
                  pathname === tab.href || pathname.startsWith(tab.href + "/")
                    ? "bg-[#F0FAF7] text-[#0D7C66]"
                    : "text-[#5C4A3A] hover:bg-[#F0FAF7]"
                }`}
              >
                <span className="font-[family-name:var(--font-mukta)]">{t(tab.key)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}