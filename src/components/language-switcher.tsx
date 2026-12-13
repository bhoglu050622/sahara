"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { UI_LOCALE_OPTIONS, uiStatusTagKey, type UiLocale } from "@/lib/i18n";
import { useI18n } from "./i18n-provider";

export const LANGUAGE_SWITCHER_TEST_ID = "language-switcher";

function localeInitial(locale: UiLocale): string {
  const opt = UI_LOCALE_OPTIONS.find((o) => o.id === locale);
  if (!opt) return "अ";
  return opt.native.trim().charAt(0) || opt.english.charAt(0);
}

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const select = (id: UiLocale) => {
    setLocale(id);
    setOpen(false);
  };

  const current = UI_LOCALE_OPTIONS.find((o) => o.id === locale);
  const statusKey = uiStatusTagKey(locale);
  const listId = "language-switcher-list";

  return (
    <div ref={rootRef} className={cn("relative z-50", className)} data-testid={LANGUAGE_SWITCHER_TEST_ID}>
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="listbox"
        aria-label={t("lang.menuAria")}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex min-h-11 w-[8.25rem] max-w-[calc(100vw-11rem)] items-center justify-between gap-1 rounded-xl border border-field bg-sheet px-2 py-2 text-small font-semibold text-ink sm:min-w-[9rem] sm:max-w-[11rem] sm:gap-2 sm:px-3",
          "hover:bg-paper-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen",
        )}
      >
        <span className="flex min-w-0 flex-col items-start leading-tight">
          <span className="truncate">{current?.native ?? localeInitial(locale)}</span>
          <span className="text-caption font-medium text-ink-3">{t(statusKey)}</span>
        </span>
        <ChevronDown className="no-rtl-mirror size-4 shrink-0 text-ink-3" aria-hidden />
      </button>

      {open && (
        <ul
          id={listId}
          className="absolute end-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-field bg-sheet p-2 shadow-overlay"
          role="listbox"
          aria-label={t("lang.choose")}
        >
          {UI_LOCALE_OPTIONS.map((opt) => {
            const active = locale === opt.id;
            const tagKey = uiStatusTagKey(opt.id);
            return (
              <li key={opt.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => select(opt.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2.5 text-start text-small transition",
                    active ? "bg-paper-2 text-neem-800" : "text-ink hover:bg-paper-2/80",
                  )}
                >
                  <span className="min-w-0">
                    <span className="font-semibold">{opt.native}</span>
                    <span className="ms-2 text-caption text-ink-3">{opt.english}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <span className="text-caption text-ink-3">{t(tagKey)}</span>
                    {active ? <Check className="size-4 text-neem-700" aria-hidden /> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}