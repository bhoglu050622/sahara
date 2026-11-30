"use client";

import Link from "next/link";
import { LanguageSwitcher } from "./language-switcher";
import { useI18n } from "./i18n-provider";

export function MarketingHeader({ showAuth = true }: { showAuth?: boolean }) {
  const { t } = useI18n();
  return (
    <header className="border-b border-[#E8D8C4] bg-[#FAF6F1]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid size-10 place-items-center rounded-xl bg-[#0D7C66] text-lg font-bold text-white">स</span>
          <div>
            <span className="block font-[family-name:var(--font-mukta)] text-xl font-bold leading-tight">{t("common.brandHi")}</span>
            <span className="text-xs text-[#6B5C4E]">{t("common.brand")}</span>
          </div>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          {showAuth && (
            <nav className="flex items-center gap-2 text-sm font-medium sm:gap-3">
              <Link href="/login" className="text-[#5C4A3A] hover:text-[#0D7C66]">
                {t("nav.login")}
              </Link>
              <Link href="/signup" className="rounded-full bg-[#C45C26] px-3 py-2 text-white hover:bg-[#a84e1f] sm:px-4">
                {t("nav.signup")}
              </Link>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}