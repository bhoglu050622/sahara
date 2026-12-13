"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Hand } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPhone } from "@/lib/validation";
import type { Locale } from "@/lib/content/locales";
import type { StopOverlayCopy } from "@/lib/content/halt-copy";
import { stopCoachFooter, stopFamilyAlertStatus } from "@/lib/content/halt-copy";

export type SafetyStopAlertState = "sending" | "sent" | "idle";

type PickFn = (en: string, hi: string) => string;

export function SafetyStop({
  variant = "stop",
  kind = "red_flag",
  reason,
  quote,
  haltPrimary,
  haltSecondary,
  haltLang = "hi",
  callLocale = "hi",
  overlay,
  familyName,
  familyPhone,
  alertState = "idle",
  alertTime,
  pick,
  showRomanSubtitle = false,
  onEndCall,
  className,
}: {
  variant?: "stop" | "sos";
  kind?: "red_flag" | "user_stop";
  reason?: string;
  /** Elder's words exactly as spoken (STT), no transliteration. */
  quote?: string;
  haltPrimary?: string;
  haltSecondary?: string;
  haltLang?: string;
  callLocale?: Locale;
  overlay?: StopOverlayCopy;
  familyName?: string;
  familyPhone?: string;
  alertState?: SafetyStopAlertState;
  alertTime?: string;
  pick: PickFn;
  showRomanSubtitle?: boolean;
  onEndCall?: () => void;
  className?: string;
}) {
  const isSos = variant === "sos";
  const title =
    isSos
      ? pick("Urgent help", "तुरंत मदद")
      : haltPrimary ?? pick("Stop and sit down", "रुक जाइए, बैठ जाइए।");

  const titleRoman =
    isSos ? "Urgent help" : haltSecondary ?? pick("Ruk jaiye, baith jaiye.", "रुक जाइए, बैठ जाइए।");

  const youSaidPrimary = overlay?.youSaid.spoken ?? pick("You said:", "आपने कहा:");
  const call112Label = overlay?.call112.spoken ?? pick("Call 112", "112 पर कॉल करें");
  const endCallLabel = overlay?.endCall.spoken ?? pick("End call", "कॉल ख़त्म करें");
  const callFamilyLabel =
    overlay?.callFamily.spoken ??
    pick(`Call ${familyName ?? "family"}`, `${familyName ?? "परिवार"} को फ़ोन करें`);
  const coachFooter = stopCoachFooter(callLocale);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div
      role="alert"
      data-testid="safety-halt"
      className={cn(
        "surface-stop absolute inset-0 z-20 flex flex-col overflow-y-auto bg-laal-600 px-5 py-6 text-white",
        className,
      )}
    >
      {!isSos && <Hand className="mx-auto size-12 shrink-0" strokeWidth={1.5} aria-hidden />}
      <h2
        ref={headingRef}
        tabIndex={-1}
        data-testid="safety-stop-heading"
        className={cn("mt-4 text-center font-display font-semibold", isSos ? "text-[2.75rem] leading-tight" : "text-[3.125rem] leading-tight")}
      >
        <span lang={haltLang}>{title}</span>
      </h2>
      {!isSos && showRomanSubtitle && titleRoman !== title ? (
        <p className="text-center text-lg text-white/85">{titleRoman}</p>
      ) : null}

      {reason && <p className="mt-4 text-center text-lg leading-relaxed" lang={haltLang}>{reason}</p>}

      {quote && (
        <p className="mt-3 text-center text-base text-call-text-2" lang={haltLang}>
          <span>{youSaidPrimary}</span> &ldquo;<span className="notranslate">{quote}</span>&rdquo;
        </p>
      )}

      {isSos && (
        <p className="mt-4 text-center text-lg leading-relaxed">
          {pick(
            "If you feel chest pain, breathlessness, or you have fallen — stop exercising and call 112.",
            "सीने में दर्द, साँस फूलना या गिरने पर कसरत बंद करें और 112 पर कॉल करें।",
          )}
        </p>
      )}

      <a
        href="tel:112"
        className="mt-6 flex min-h-20 items-center justify-center rounded-md bg-white text-xl font-semibold text-laal-600"
      >
        <span lang={haltLang}>{call112Label}</span>
      </a>

      {familyPhone && (
        <a
          href={`tel:${familyPhone.replace(/\s/g, "")}`}
          className="mt-3 flex min-h-14 items-center justify-center rounded-md border-2 border-white/80 text-lg font-medium text-white"
        >
          <span lang={haltLang}>{callFamilyLabel}</span> · {formatPhone(familyPhone)}
        </a>
      )}

      {kind === "red_flag" && familyName && alertState !== "idle" && (
        <p className="mt-4 text-center text-sm text-call-text-2" aria-live="polite" lang={haltLang}>
          {stopFamilyAlertStatus(callLocale, alertState === "sending" ? "sending" : "sent", {
            familyName,
            time: alertTime,
          })}
        </p>
      )}

      {onEndCall && !isSos && (
        <button
          type="button"
          onClick={onEndCall}
          className="mt-4 min-h-14 rounded-md border border-white/60 text-lg font-medium text-white"
        >
          <span lang={haltLang}>{endCallLabel}</span>
        </button>
      )}

      <p className="mt-auto pt-6 text-center text-xs text-call-text-2" lang={haltLang}>
        {coachFooter}
      </p>

      {isSos && (
        <Link
          href="/elder"
          className="mt-3 flex min-h-11 items-center justify-center text-base font-medium text-white/90 underline"
        >
          {pick("Back to home", "होम पर वापस")}
        </Link>
      )}
    </div>
  );
}