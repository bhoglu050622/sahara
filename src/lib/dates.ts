import type { UiLocale } from "@/lib/i18n";
import { isLatinMarketingUi } from "@/lib/i18n";

export const APP_TIMEZONE = "Asia/Kolkata";

function intlLocale(locale: UiLocale): string {
  if (isLatinMarketingUi(locale)) return "en-IN";
  if (locale === "pa") return "pa-IN";
  return "hi-IN";
}

/** YYYY-MM-DD for a moment, in India time (the elder's calendar, not the server's). */
export function dateKey(d: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** The instant at which `hh:mm` IST happens on a given date key. */
export function istInstant(key: string, hhmm: string, plusMinutes = 0): Date {
  const [y, m, d] = key.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm + plusMinutes) - 330 * 60_000);
}

export function formatDayLabel(key: string, locale: UiLocale = "en-IN"): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(intlLocale(locale), {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function hour24IST(iso: string): number {
  const d = new Date(iso);
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hour12: false,
      timeZone: APP_TIMEZONE,
    }).format(d),
  );
}

function dayPeriodLabel(locale: UiLocale, hour24: number): string {
  if (locale === "pa") {
    if (hour24 < 12) return "ਸਵੇਰ";
    if (hour24 < 17) return "ਦੁਪਹਿਰ";
    return "ਸ਼ਾਮ";
  }
  if (hour24 < 12) return "सुबह";
  if (hour24 < 17) return "दोपहर";
  return "शाम";
}

function formatTimeParts(iso: string, locale: UiLocale): string {
  const d = new Date(iso);
  if (isLatinMarketingUi(locale)) {
    return d.toLocaleTimeString(intlLocale(locale), {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: APP_TIMEZONE,
    });
  }
  const parts = new Intl.DateTimeFormat(intlLocale(locale), {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: APP_TIMEZONE,
  }).formatToParts(d);
  const hour = parts.find((p) => p.type === "hour")?.value ?? "";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "";
  const period = dayPeriodLabel(locale, hour24IST(iso));
  return `${period} ${hour}:${minute}`;
}

export function formatTimeIST(iso: string, locale: UiLocale = "en-IN"): string {
  return formatTimeParts(iso, locale);
}

export function formatDateTimeIST(iso: string, locale: UiLocale = "en-IN"): string {
  const d = new Date(iso);
  const intl = intlLocale(locale);
  const datePart = new Intl.DateTimeFormat(intl, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: APP_TIMEZONE,
  }).format(d);
  return `${datePart}, ${formatTimeParts(iso, locale)}`;
}

/** "Monday, 30 November" / "सोमवार, 30 नवंबर" for a date key, used as a page title instead of a greeting. */
export function formatLongDay(key: string, locale: UiLocale): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(intlLocale(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}