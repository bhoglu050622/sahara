"use client";

import { isEnglishUi, type UiLocale } from "@/lib/i18n";
import type { Locale } from "@/lib/content/locales";
import { cn } from "@/lib/utils";

type SpokenLineProps = {
  /** Roman Hinglish / English line Sahara says. */
  spoken: string;
  /** Devanagari (or native-script) counterpart. */
  display: string;
  locale: UiLocale;
  /** 0–1 speaking-line progress. */
  speakProgress?: number;
  /** Landing/family surfaces: Roman leads on EN. Elder: native script leads. */
  surface?: "marketing" | "elder";
  dark?: boolean;
  /** Marketing: show only the script line (no Roman pair) for non-English UI. */
  scriptOnly?: boolean;
  /** Live call caption: one script for the spoken call locale. */
  callLocale?: Locale | UiLocale;
  /** When set, overrides script choice for call captions (transcript Latin toggle). */
  callShowLatin?: boolean;
  className?: string;
};

export function SpokenLine({
  spoken,
  display,
  locale,
  speakProgress = 0,
  surface = "marketing",
  dark = false,
  scriptOnly = false,
  callLocale,
  callShowLatin,
  className,
}: SpokenLineProps) {
  const en = isEnglishUi(locale);
  const marketing = surface === "marketing";
  const romanLead = marketing ? en : !en;
  const hinglish = locale === "hi-Latn";

  if (surface === "elder" && callLocale) {
    const latin =
      callShowLatin ?? (callLocale === "hi-Latn" || callLocale === "en-IN");
    const line = latin ? spoken : display && display !== spoken ? display : spoken;
    const p = Math.min(1, Math.max(0, speakProgress));
    return (
      <div className={cn("spoken relative pt-3.5", className)}>
        <div className="absolute top-0 right-0 left-0 h-[3px] overflow-hidden rounded-sm" aria-hidden>
          <span className={cn("absolute inset-0", dark ? "bg-call-line" : "bg-rule")} />
          <span
            className={cn(
              "spoken-fill absolute inset-0 origin-left motion-safe:transition-transform motion-reduce:transition-none",
              dark ? "bg-neem-300" : "bg-neem-500",
            )}
            style={{ transform: `scaleX(${p})` }}
          />
        </div>
        <p
          className={cn(
            "text-elder font-semibold leading-relaxed",
            latin ? "text-lead font-medium" : "font-deva",
            dark && "text-call-text",
          )}
          lang={latin ? undefined : "hi"}
        >
          {line}
        </p>
      </div>
    );
  }

  if (scriptOnly && marketing && !en && !hinglish) {
    return (
      <div className={cn("spoken relative pt-3.5", className)}>
        <p lang="hi" className={cn("font-deva text-elder font-semibold leading-relaxed", dark && "text-call-text")}>
          {display}
        </p>
      </div>
    );
  }
  if (scriptOnly && marketing && (en || hinglish)) {
    return (
      <div className={cn("spoken relative pt-3.5", className)}>
        <p className={cn("text-lead font-medium leading-snug", dark && "text-call-text")}>{spoken}</p>
      </div>
    );
  }

  const roman = (
    <p
      className={cn(
        "text-lead font-medium leading-snug",
        dark && "text-call-text",
        !romanLead && "text-ink-2 text-small font-normal",
      )}
    >
      {spoken}
    </p>
  );
  const deva = (
    <p
      lang="hi"
      className={cn(
        "font-deva leading-relaxed",
        romanLead ? "text-ink-2 text-small" : "text-elder font-semibold text-ink",
        dark && romanLead && "text-call-text-2",
        dark && !romanLead && "text-call-text",
      )}
    >
      {display}
    </p>
  );

  const p = Math.min(1, Math.max(0, speakProgress));

  return (
    <div className={cn("spoken relative pt-3.5", className)}>
      <div className="absolute top-0 right-0 left-0 h-[3px] overflow-hidden rounded-sm" aria-hidden>
        <span className={cn("absolute inset-0", dark ? "bg-call-line" : "bg-rule")} />
        <span
          className={cn(
            "spoken-fill absolute inset-0 origin-left motion-safe:transition-transform motion-reduce:transition-none",
            dark ? "bg-neem-300" : "bg-neem-500",
          )}
          style={{ transform: `scaleX(${p})` }}
        />
      </div>
      <div className="flex flex-col gap-1">
        {romanLead ? (
          <>
            {roman}
            {deva}
          </>
        ) : (
          <>
            {deva}
            {roman}
          </>
        )}
      </div>
    </div>
  );
}