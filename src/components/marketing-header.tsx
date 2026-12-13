"use client";

import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { LanguageSwitcher } from "./language-switcher";
import { useI18n } from "./i18n-provider";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "#how", key: "landing.navHow" as const },
  { href: "#features", key: "landing.navFeatures" as const },
  { href: "#safety", key: "landing.navSafety" as const },
];

export function MarketingHeader({ showAuth = true }: { showAuth?: boolean }) {
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-20 border-b border-rule bg-paper overflow-x-clip">
      <div className="mx-auto flex h-[4.5rem] max-w-[1240px] min-w-0 items-center gap-3 px-5 md:h-[4.75rem] md:gap-6 md:px-8">
        <Wordmark size={36} variant="lockup" />
        <nav
          className="ml-auto hidden min-w-0 items-center gap-6 text-small font-medium text-ink-2 md:flex"
          aria-label="Landing"
        >
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="border-b-2 border-transparent py-2 whitespace-nowrap hover:border-ink hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neem-700"
            >
              {t(item.key)}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3 md:ml-0">
          <LanguageSwitcher />
          {showAuth && (
            <>
              <Link href="/login" className="hidden text-small font-semibold text-ink-2 sm:inline">
                {t("nav.login")}
              </Link>
              <Link
                href="/signup"
                className={cn(
                  "inline-flex h-11 shrink-0 items-center rounded-md bg-neem-700 px-4 text-small font-bold text-sheet",
                  "hover:bg-neem-800 active:translate-y-px",
                )}
              >
                {t("nav.getStarted")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}