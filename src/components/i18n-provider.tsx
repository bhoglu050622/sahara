"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  t as translate,
  type MessageKey,
  UI_LOCALE_COOKIE,
  parseUiLocale,
  type UiLocale,
} from "@/lib/i18n";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

type I18nContextValue = {
  locale: UiLocale;
  setLocale: (next: UiLocale) => void;
  t: (key: MessageKey) => string;
  /** Inline copy that only one screen uses: pick the English or Hindi string for the active locale. */
  pick: (en: string, hi: string) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: UiLocale;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<UiLocale>(initialLocale);

  const persist = useCallback((next: UiLocale) => {
    try {
      localStorage.setItem(UI_LOCALE_COOKIE, next);
    } catch {
      /* ignore */
    }
    document.cookie = `${UI_LOCALE_COOKIE}=${next};path=/;max-age=${COOKIE_MAX_AGE};SameSite=Lax`;
    document.documentElement.lang = next === "en" ? "en-IN" : "hi-IN";
    void fetch("/api/user/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: next }),
    });
  }, []);

  const setLocale = useCallback(
    (next: UiLocale) => {
      setLocaleState(next);
      persist(next);
    },
    [persist],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key: MessageKey) => translate(locale, key),
      pick: (en: string, hi: string) => (locale === "en" ? en : hi),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

/** Client-only: read stored locale on first paint */
export function readStoredLocale(fallback: UiLocale = "hi"): UiLocale {
  if (typeof window === "undefined") return fallback;
  try {
    const fromStorage = localStorage.getItem(UI_LOCALE_COOKIE);
    if (fromStorage) return parseUiLocale(fromStorage);
  } catch {
    /* ignore */
  }
  const match = document.cookie.match(new RegExp(`${UI_LOCALE_COOKIE}=(hi|en)`));
  return parseUiLocale(match?.[1]);
}