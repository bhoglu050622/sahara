"use client";

import { AppLogoutButton } from "@/components/app-logout-button";
import { useI18n } from "@/components/i18n-provider";
import { UI_LOCALE_OPTIONS, parseUiLocale } from "@/lib/i18n";

export function ShellControls({ elder = false }: { elder?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div className={`flex min-w-0 flex-wrap items-center gap-2 [&>button]:rounded-btn [&>button]:text-ink-2 [&>button:hover]:bg-paper-2 ${
      elder ? "[&>button]:min-h-14 [&>button]:text-elder" : ""
    }`}>
      <select
        aria-label={t("lang.menuAria")}
        data-testid="language-switcher"
        value={locale}
        onChange={event => setLocale(parseUiLocale(event.target.value))}
        className={`max-w-full rounded-btn border border-rule bg-sheet px-3 text-ink hover:border-terracotta ${
          elder ? "min-h-14 text-elder" : "min-h-11 text-small"
        }`}
      >
        {UI_LOCALE_OPTIONS.map(({ id, native }) => (
          <option key={id} value={id}>{native}</option>
        ))}
      </select>
      <AppLogoutButton />
    </div>
  );
}
