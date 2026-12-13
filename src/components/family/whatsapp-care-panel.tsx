"use client";

import { Check, Hand, Languages, Moon, Phone } from "lucide-react";
import type { Elder, Language, SessionRecord } from "@/lib/types";
import { dateKey, shiftDateKey } from "@/lib/dates";
import { languageMeta, type SarvamLangCode } from "@/v4/live/languages";
import { cn } from "@/lib/utils";

/** Stitch warm-editorial tokens with literal fallbacks so the page renders before globals land. */
export const ST = {
  alabaster: "var(--st-alabaster,#FAF7F2)",
  stone: "var(--st-stone,#F2ECE3)",
  card: "var(--st-card,#FFFFFF)",
  sand: "var(--st-sand,#E6DDD2)",
  ink: "var(--st-ink,#1A1917)",
  grey: "var(--st-grey,#5E5850)",
  terracotta: "var(--st-terracotta,#D95D39)",
  terracottaDeep: "var(--st-terracotta-deep,#B34120)",
  terracottaSoft: "var(--st-terracotta-soft,#FFEDE8)",
  sage: "var(--st-sage,#2E7D5B)",
  sageSoft: "var(--st-sage-soft,#E7F4EE)",
  crimson: "var(--st-crimson,#C62828)",
  crimsonSoft: "var(--st-crimson-soft,#FDECEC)",
  serif: "var(--st-font-serif,'Playfair Display'),Georgia,serif",
  sans: "var(--st-font-sans,'Poppins'),var(--st-font-indic,'Noto Sans Devanagari','Noto Sans Tamil','Noto Sans Bengali','Noto Sans Gurmukhi',system-ui),sans-serif",
  mono: "var(--st-font-mono,'Spline Sans Mono'),ui-monospace,monospace",
} as const;

export type RhythmState = "done" | "rest" | "pain" | "upcoming";
export type RhythmDay = { key: string; short: string; initial: string; state: RhythmState; today: boolean };

const STATIC_PATTERN: RhythmState[] = ["done", "done", "rest", "done", "done", "pain", "done"];

function weekdayOf(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const short = date.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" });
  return { short, initial: short.charAt(0) };
}

/** Last seven IST days ending today. Uses real sessions when any exist, else a calm static fallback. */
export function deriveRhythm(sessions: SessionRecord[] | undefined, today = dateKey()): RhythmDay[] {
  const keys = Array.from({ length: 7 }, (_, i) => shiftDateKey(today, i - 6));
  const inWindow = (sessions ?? []).filter((s) => keys.includes(s.date));
  return keys.map((key, i) => {
    const { short, initial } = weekdayOf(key);
    const isToday = key === today;
    let state: RhythmState;
    if (inWindow.length === 0) {
      state = STATIC_PATTERN[i]!;
    } else {
      const day = inWindow.filter((s) => s.date === key);
      if (day.some((s) => s.status === "stopped" || s.redFlag)) state = "pain";
      else if (day.some((s) => s.status === "completed")) state = "done";
      else state = isToday ? "upcoming" : "rest";
    }
    return { key, short, initial, state, today: isToday };
  });
}

const LANGUAGE_CODES: Record<Language, SarvamLangCode[]> = {
  hindi: ["hi-IN"],
  hinglish: ["hi-IN", "en-IN"],
  english: ["en-IN"],
  bengali_hindi: ["bn-IN", "hi-IN"],
  punjabi_hindi: ["pa-IN", "hi-IN"],
};

/** Native-script language names for the elder's call + summary languages. */
export function deriveLanguages(elder: Elder | undefined): string[] {
  if (!elder) return ["हिन्दी", "தமிழ்", "English"];
  const codes: string[] = [];
  const call = languageMeta(elder.callLocale)?.code;
  if (call) codes.push(call);
  for (const c of LANGUAGE_CODES[elder.language] ?? ["hi-IN"]) if (!codes.includes(c)) codes.push(c);
  if (!codes.includes("en-IN")) codes.push("en-IN");
  return codes.map((c) => languageMeta(c)?.native ?? c);
}

function to12h(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "Tomorrow · 7:15 AM IST · Any phone" from the elder's saved call time. */
export function describeNextCall(callTime: string | undefined, now = new Date()): string {
  const valid = callTime && /^([01]\d|2[0-3]):[0-5]\d$/.test(callTime) ? callTime : "07:15";
  const istNow = new Date(now.getTime() + 330 * 60_000);
  const nowMinutes = istNow.getUTCHours() * 60 + istNow.getUTCMinutes();
  const [h, m] = valid.split(":").map(Number);
  const day = h * 60 + m > nowMinutes ? "Today" : "Tomorrow";
  return `${day} · ${to12h(valid)} IST · Any phone`;
}

function RhythmDot({ day }: { day: RhythmDay }) {
  const label = { done: "completed", rest: "rest day", pain: "stopped early for pain", upcoming: "call still to come" }[day.state];
  const Icon = day.state === "done" ? Check : day.state === "pain" ? Hand : day.state === "rest" ? Moon : Phone;
  return (
    <li className="flex flex-col items-center gap-2" aria-label={`${day.short}: ${label}`}>
      <span
        className={cn(
          "grid size-8 place-items-center rounded-full sm:size-9",
          day.state === "done" && "bg-[var(--st-sage,#2E7D5B)] text-white",
          day.state === "pain" && "bg-[var(--st-crimson,#C62828)] text-white",
          day.state === "rest" && "border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-stone,#F2ECE3)] text-[var(--st-grey,#5E5850)]",
          day.state === "upcoming" && "border-2 border-dashed border-[var(--st-terracotta,#D95D39)] bg-[var(--st-card,#FFFFFF)] text-[var(--st-terracotta-deep,#B34120)]",
        )}
      >
        <Icon className="size-4" strokeWidth={2.4} aria-hidden />
      </span>
      <span
        className={cn("text-[13px] leading-[18px]", day.today ? "font-semibold text-[var(--st-ink,#1A1917)]" : "text-[var(--st-grey,#5E5850)]")}
        style={{ fontFamily: ST.mono }}
        aria-hidden
      >
        <span className="sm:hidden">{day.initial}</span>
        <span className="hidden sm:inline">{day.short}</span>
      </span>
    </li>
  );
}

export function WhatsAppCarePanel({
  rhythm,
  nextCall,
  languages,
}: {
  rhythm: RhythmDay[];
  nextCall: string;
  languages: string[];
}) {
  const done = rhythm.filter((d) => d.state === "done").length;
  const rest = rhythm.filter((d) => d.state === "rest").length;
  const pain = rhythm.filter((d) => d.state === "pain").length;
  return (
    <article
      className="flex flex-col gap-6 rounded-[24px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] p-5 sm:p-7"
      aria-labelledby="wa-rhythm-heading"
      data-testid="wa-recovery-rhythm"
    >
      <header className="flex flex-col gap-1">
        <h2 id="wa-rhythm-heading" className="text-[20px] font-semibold leading-7 text-[var(--st-ink,#1A1917)]">
          7-Day Recovery Rhythm
        </h2>
        <p className="text-[15px] leading-6 text-[var(--st-grey,#5E5850)]">
          Week 3 Knee &amp; Mobility · {done} completed, {rest} rest{pain ? `, ${pain} pain-stopped` : ""}
        </p>
      </header>

      <ol className="flex items-start justify-between gap-1 rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-3.5 sm:p-5">
        {rhythm.map((d) => (
          <RhythmDot key={d.key} day={d} />
        ))}
      </ol>

      <div className="flex items-start gap-3.5 rounded-[16px] bg-[var(--st-stone,#F2ECE3)] p-4 sm:p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] text-[var(--st-terracotta-deep,#B34120)]">
          <Phone className="size-5" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[13px] font-medium leading-[18px] text-[var(--st-grey,#5E5850)]">Next scheduled phone call</span>
          <span className="text-[17px] font-semibold leading-6 text-[var(--st-ink,#1A1917)]" data-testid="wa-next-call">
            {nextCall}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--st-sand,#E6DDD2)] pt-4">
        <span className="text-[13px] font-medium leading-[18px] text-[var(--st-grey,#5E5850)]">Preferred languages</span>
        <ul className="flex flex-wrap gap-2" aria-label="Preferred languages">
          {languages.map((lang, i) => (
            <li
              key={lang}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--st-terracotta,#D95D39)] bg-[var(--st-terracotta-soft,#FFEDE8)] px-3.5 text-[13px] font-medium leading-[18px] text-[var(--st-terracotta-deep,#B34120)]"
            >
              {i === 0 ? <Languages className="size-4" aria-hidden /> : null}
              {lang}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
