import { isLocale } from "@/lib/content/locales";
import type { UiLocale } from "./types";

const LEGACY_EN = new Set(["en", "english"]);

function parseCookieLocale(raw: string): UiLocale {
  const normalized = raw.trim();
  if (LEGACY_EN.has(normalized)) return "en-IN";
  if (isLocale(normalized)) return normalized;
  return "hi";
}

/** Route default when no `sahara_ui_locale` cookie (Aman decision, Dec 2026). Cookie overrides. */
export function defaultUiLocaleForPath(pathname: string): UiLocale {
  const path = pathname.split("?")[0] || "/";
  if (path === "/call" || path.startsWith("/elder")) return "hi";
  return "en-IN";
}

export function resolveServerUiLocale(cookieValue: string | undefined, pathname: string): UiLocale {
  if (cookieValue?.trim()) return parseCookieLocale(cookieValue);
  return defaultUiLocaleForPath(pathname);
}