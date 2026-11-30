"use client";

import Link from "next/link";
import { LanguageSwitcher } from "./language-switcher";
import { useI18n } from "./i18n-provider";

export function MarketingHeader({ showAuth = true }: { showAuth?: boolean }) {
  const { t } = useI18n();
  return (
    <header className="border-b border-[#2A2118]/8 bg-[#FAF6F1]">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2" aria-label="Sahara">
          <span className="grid size-9 place-items-center rounded-lg bg-[#0D7C66] font-[family-name:var(--font-mukta)] text-lg font-semibold text-white">
            स
          </span>
          <span className="leading-none">
            <span className="block font-[family-name:var(--font-mukta)] text-lg font-semibold">{t("common.brandHi")}</span>
            <span className="text-xs text-[#6B5C4E]">{t("common.brand")}</span>
          </span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <LanguageSwitcher />
          {showAuth && (
            <nav className="flex items-center gap-2 text-sm font-medium sm:gap-4">
              <Link href="/login" className="text-[#5C4A3A] transition-colors hover:text-[#0D7C66]">
                {t("nav.login")}
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-9 items-center rounded-[10px] bg-[#0D7C66] px-4 text-white transition-colors hover:bg-[#0a6b58]"
              >
                {t("nav.signup")}
              </Link>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
