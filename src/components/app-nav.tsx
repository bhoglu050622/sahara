"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MessageKey } from "@/lib/i18n";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

export interface NavTab {
  href: string;
  key: MessageKey;
}

/** A tab is active on its own path and on deeper paths, but the section root only matches itself. */
export function isTabActive(pathname: string, href: string, rootHref: string): boolean {
  if (href === rootHref) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Header tabs for tablets and desktops (the bottom bar covers phones). */
export function DesktopNav({ tabs, rootHref, label }: { tabs: NavTab[]; rootHref: string; label: string }) {
  const { t } = useI18n();
  const pathname = usePathname();
  return (
    <nav className="hidden md:block" aria-label={label}>
      <ul className="flex items-center gap-1">
        {tabs.map((tab) => {
          const active = isTabActive(pathname, tab.href, rootHref);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium font-[family-name:var(--font-mukta)]",
                  active ? "bg-[#F0FAF7] text-[#0D7C66]" : "text-[#5C4A3A] transition-colors hover:bg-[#F3EEE6]",
                )}
              >
                {t(tab.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Fixed bottom tab bar for phones. */
export function MobileNav({ tabs, rootHref, label }: { tabs: NavTab[]; rootHref: string; label: string }) {
  const { t } = useI18n();
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8D8C4] bg-white px-2 py-2 md:hidden" aria-label={label}>
      <ul className="mx-auto grid max-w-lg grid-cols-4 gap-1">
        {tabs.map((tab) => {
          const active = isTabActive(pathname, tab.href, rootHref);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center rounded-xl text-xs font-medium",
                  active ? "bg-[#F0FAF7] text-[#0D7C66]" : "text-[#5C4A3A] transition-colors hover:bg-[#F3EEE6]",
                )}
              >
                <span className="font-[family-name:var(--font-mukta)]">{t(tab.key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
