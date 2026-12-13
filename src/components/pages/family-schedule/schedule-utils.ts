import { APP_TIMEZONE, dateKey, istInstant, shiftDateKey } from "@/lib/dates";
import type { Locale } from "@/lib/content/locales";
import { isLocale, languageToLocale, localeToLanguage } from "@/lib/content/locales";
import type { Elder, SessionRecord } from "@/lib/types";
import { formatClock } from "@/lib/conversation/language";

export type WeekdayId = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export const WEEKDAY_ORDER: WeekdayId[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export const WEEKDAY_LABEL: Record<WeekdayId, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

export type MorningStatus = "completed" | "upcoming" | "rest" | "missed";

export type MorningPreview = {
  dateKey: string;
  weekday: WeekdayId;
  label: string;
  status: MorningStatus;
};

const GREETING_TO_LOCALE: Record<string, Locale> = {
  hi: "hi",
  pa: "pa",
  bn: "bn",
  ta: "ta",
  te: "te",
  kn: "kn",
  ml: "ml",
  gu: "gu",
  or: "or",
  as: "as",
  ur: "ur",
  mr: "mr",
  en: "en-IN",
  bho: "hi",
};

const LOCALE_TO_GREETING: Partial<Record<Locale, string>> = {
  hi: "hi",
  "hi-Latn": "hi",
  "en-IN": "en",
  pa: "pa",
  bn: "bn",
  mr: "mr",
  te: "te",
  ta: "ta",
  gu: "gu",
  kn: "kn",
  ml: "ml",
  or: "or",
  as: "as",
  ur: "ur",
};

export function greetingIdFromElder(elder: Elder): string {
  const locale =
    elder.callLocale && isLocale(elder.callLocale) ? elder.callLocale : languageToLocale(elder.language);
  return LOCALE_TO_GREETING[locale] ?? "hi";
}

export function localeFromGreetingId(id: string): Locale {
  return GREETING_TO_LOCALE[id] ?? "hi";
}

export function languageFromGreetingId(id: string) {
  return localeToLanguage(localeFromGreetingId(id));
}

export function maskElderPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const local = digits.length >= 10 ? digits.slice(-10) : digits;
  if (local.length < 4) return "+91 ••••• ••••";
  return `+91 ${local.slice(0, 2)}••• ••${local.slice(-3)}`;
}

function weekdayFromDateKey(key: string): WeekdayId {
  const [y, m, d] = key.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d, 12));
  const short = utc.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }).toLowerCase();
  const hit = WEEKDAY_ORDER.find((w) => short.startsWith(w.slice(0, 3)));
  return hit ?? "mon";
}

function sessionOnDate(sessions: SessionRecord[], key: string): SessionRecord | undefined {
  return sessions.find((s) => s.date === key);
}

function isRestDay(weekday: WeekdayId, thuRest: boolean, activeDays: Set<WeekdayId>): boolean {
  if (thuRest && weekday === "thu") return true;
  return !activeDays.has(weekday);
}

export function buildMorningPreviews(opts: {
  callTime: string;
  sessions: SessionRecord[];
  thuRest: boolean;
  activeDays: Set<WeekdayId>;
  horizon?: number;
}): { mornings: MorningPreview[]; nextCallLine: string | null } {
  const horizon = opts.horizon ?? 7;
  const today = dateKey();
  const now = new Date();
  const mornings: MorningPreview[] = [];
  let cursor = today;
  let guard = 0;

  while (mornings.length < horizon && guard < 21) {
    guard += 1;
    const weekday = weekdayFromDateKey(cursor);
    const rest = isRestDay(weekday, opts.thuRest, opts.activeDays);
    const session = sessionOnDate(opts.sessions, cursor);
    let status: MorningStatus = "upcoming";

    if (rest) status = "rest";
    else if (session?.status === "completed") status = "completed";
    else if (cursor < today) status = "missed";
    else if (cursor === today) {
      const callAt = istInstant(cursor, opts.callTime);
      status = now > callAt && !session ? "missed" : "upcoming";
    }

    const [y, m, d] = cursor.split("-").map(Number);
    const label = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });

    mornings.push({ dateKey: cursor, weekday, label, status });
    cursor = shiftDateKey(cursor, 1);
  }

  const next = mornings.find((m) => m.status === "upcoming");
  const nextCallLine = next
    ? `Next call: ${WEEKDAY_LABEL[next.weekday]} ${formatClock(opts.callTime)} IST`
    : null;

  return { mornings, nextCallLine };
}

export function istNowLabel(): string {
  return new Date().toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: APP_TIMEZONE,
    hour12: true,
  });
}