"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { ChevronDown, Check } from "lucide-react";
import type { SignupDraft } from "./signup-draft";
import { CALL_LANGUAGES } from "@/components/hydrogen/greetings";
import { maskPhone } from "./signup-draft";

const FIELD =
  "mt-1 block w-full min-h-14 min-w-0 rounded-btn border border-rule bg-sheet px-4 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus";

export function SignupSummaryCards({
  step,
  draft,
  digits,
  verified,
  onPatch,
}: {
  step: number;
  draft: SignupDraft;
  digits: string;
  verified: boolean;
  onPatch: (patch: Partial<SignupDraft>) => void;
}) {
  if (!verified) return null;

  const langLabel = CALL_LANGUAGES.find((l) => l.id === draft.language)?.label ?? "Hindi";

  return (
    <div className="min-w-0 space-y-3" aria-label="Setup summary">
      <SummaryCard
        active={step === 1}
        done={step > 1}
        step={1}
        title="Who are we caring for?"
        defaultOpen={step === 1}
      >
        {step === 1 ? (
          <div className="space-y-3">
            <div className="flex min-w-0 items-center gap-3 rounded-tile border border-rule/60 bg-sheet p-3">
              <Image
                src="/v4-media/papaji-gentle-mobility.png"
                alt=""
                width={44}
                height={44}
                className="size-11 shrink-0 rounded-full border border-rule object-cover object-top"
              />
              <div className="min-w-0">
                <p className="truncate text-body font-bold text-ink">
                  {draft.salutation} · {draft.elderName}
                </p>
                <p className="text-caption text-ink-3">72 · {draft.elderCity}</p>
              </div>
            </div>
            <div>
              <p className="text-[12px] font-bold text-ink-2">Language Sahara will speak</p>
              <div className="mt-1.5 flex min-w-0 flex-wrap gap-1.5">
                {CALL_LANGUAGES.slice(0, 3).map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => onPatch({ language: lang.id })}
                    className={`min-h-11 rounded-pill border px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:shadow-focus ${
                      draft.language === lang.id
                        ? "border-terracotta bg-terracotta text-sheet"
                        : "border-rule bg-sheet text-ink-2 hover:border-ink/30"
                    }`}
                    aria-pressed={draft.language === lang.id}
                  >
                    {lang.label}
                  </button>
                ))}
                <label className="sr-only" htmlFor="signup-lang-more">
                  More languages
                </label>
                <select
                  id="signup-lang-more"
                  value={draft.language}
                  onChange={(e) => onPatch({ language: e.target.value })}
                  className="min-h-11 max-w-full rounded-pill border border-rule bg-sheet px-2.5 text-[12px] text-ink-2"
                >
                  {CALL_LANGUAGES.map((lang) => (
                    <option key={lang.id} value={lang.id}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="font-mono text-caption text-ink-3 tabular-nums">
              WhatsApp verified · +91 {maskPhone(digits)}
            </p>
          </div>
        ) : (
          <p className="text-body text-ink-2">
            {draft.rohitName} · {draft.rohitCity} — {langLabel} for {draft.salutation}
          </p>
        )}
      </SummaryCard>

      <SummaryCard
        active={step === 2}
        done={step > 2}
        step={2}
        title="Morning call time"
        defaultOpen={step === 2}
      >
        {step === 2 ? (
          <div className="space-y-3">
            <label className="block min-w-0 text-caption font-bold text-ink-2">
              Elder full name
              <input className={FIELD} value={draft.elderName} onChange={(e) => onPatch({ elderName: e.target.value })} />
            </label>
            <label className="block min-w-0 text-caption font-bold text-ink-2">
              What Sahara calls them
              <input className={FIELD} value={draft.salutation} onChange={(e) => onPatch({ salutation: e.target.value })} />
            </label>
            <label className="block min-w-0 text-caption font-bold text-ink-2">
              City
              <input className={FIELD} value={draft.elderCity} onChange={(e) => onPatch({ elderCity: e.target.value })} />
            </label>
            <label className="block min-w-0 text-caption font-bold text-ink-2">
              Phone (keypad phone is welcome)
              <input
                className={FIELD}
                inputMode="tel"
                value={draft.elderPhone}
                onChange={(e) => onPatch({ elderPhone: e.target.value })}
                placeholder="10-digit mobile"
              />
            </label>
            <label className="block min-w-0 text-caption font-bold text-ink-2">
              Emergency contact
              <input className={FIELD} value={draft.emergency} onChange={(e) => onPatch({ emergency: e.target.value })} />
            </label>
            <fieldset>
              <legend className="text-caption font-bold text-ink-2">Morning call time (IST)</legend>
              <div className="mt-2 flex min-w-0 flex-wrap gap-2">
                {["06:30", "07:00", "07:15", "07:30", "08:00"].map((time) => (
                  <button
                    key={time}
                    type="button"
                    onClick={() => onPatch({ callTime: time })}
                    className={`sahara-btn min-h-14 min-w-[4.5rem] rounded-pill px-3 font-mono text-body tabular-nums focus-visible:outline-none focus-visible:shadow-focus ${
                      draft.callTime === time ? "bg-terracotta text-sheet" : "border border-rule bg-paper text-ink"
                    }`}
                    aria-pressed={draft.callTime === time}
                  >
                    {time}
                  </button>
                ))}
              </div>
            </fieldset>
            <p className="text-caption text-ink-3">Works on keypad phones — Sahara calls the elder number directly.</p>
          </div>
        ) : (
          <div className="flex min-w-0 items-center justify-between gap-3 rounded-tile border border-rule/50 bg-paper p-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-tile border border-dhoop/30 bg-dhoop-100">
                <span className="font-mono text-[15px] font-medium tabular-nums text-ink leading-none">
                  {draft.callTime}
                </span>
                <span className="text-[10px] font-bold uppercase text-ink-3">IST</span>
              </div>
              <div className="min-w-0">
                <p className="text-body font-bold text-ink">Every morning</p>
                <p className="text-caption text-ink-3 truncate">
                  {draft.salutation} · {draft.elderCity}
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-pill bg-neem-50 px-2 py-1 text-[11px] font-bold text-neem-700">Keypad OK</span>
          </div>
        )}
      </SummaryCard>

      <SummaryCard
        active={step === 3}
        done={false}
        step={3}
        title="Care program"
        defaultOpen={step === 3}
      >
        {step === 3 ? (
          <div className="space-y-3">
            <ProgramRow />
            <label className="block min-w-0 text-caption font-bold text-ink-2">
              A warm welcome note for Papa ji&apos;s first call
              <textarea
                className={`${FIELD} min-h-28 resize-y py-3`}
                value={draft.note}
                onChange={(e) => onPatch({ note: e.target.value })}
                placeholder="Papa ji, main Bengaluru se hoon — kal subah pehli baar Sahara aapko call karegi."
              />
            </label>
            <WelcomeMic onText={(note) => onPatch({ note })} />
            <label className="flex min-w-0 cursor-pointer items-start gap-3 rounded-tile border border-rule bg-paper p-3">
              <input
                type="checkbox"
                checked={draft.consent}
                onChange={(e) => onPatch({ consent: e.target.checked })}
                className="mt-1 size-5 shrink-0 rounded border-rule text-terracotta focus-visible:shadow-focus"
              />
              <span className="text-body text-ink-2">
                I understand Sahara is an exercise companion, not a doctor. Key <strong>9</strong> or &quot;Ruko&quot;
                pauses immediately; emergencies use <strong>112</strong>.
              </span>
            </label>
          </div>
        ) : (
          <ProgramRow compact />
        )}
      </SummaryCard>
    </div>
  );
}

function ProgramRow({ compact }: { compact?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-3 rounded-tile border border-rule/50 bg-paper ${compact ? "p-2" : "p-3"}`}>
      <Image
        src="/v4-media/video-companion-physio.png"
        alt=""
        width={48}
        height={48}
        className="size-12 shrink-0 rounded-full border-2 border-neem/40 object-cover object-top"
      />
      <div className="min-w-0 flex-1">
        <p className="text-body font-bold leading-snug text-ink">Week-3 Knee &amp; Mobility</p>
        <p className="text-caption text-ink-3">Designed by Dr. Neha Mehta</p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-neem-50 px-2 py-1 text-[11px] font-bold text-neem-700">
        <Check className="size-3.5" aria-hidden />
        Selected
      </span>
    </div>
  );
}

function SummaryCard({
  children,
  step,
  title,
  active,
  done,
  defaultOpen,
}: {
  children: ReactNode;
  step: number;
  title: string;
  active: boolean;
  done: boolean;
  defaultOpen: boolean;
}) {
  const border = active ? "border-2 border-terracotta bg-terracotta-50/40" : "border border-rule bg-sheet";
  return (
    <details
      open={defaultOpen}
      className={`min-w-0 rounded-card p-4 shadow-warm-sm transition-colors ${border} ${!active && !done ? "opacity-95" : ""}`}
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-2 marker:content-none [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold uppercase tracking-wide text-ink-3">{`Step ${step}`}</p>
          <h3 className="font-display text-title font-semibold leading-tight text-ink">{title}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span
            className={`flex size-8 items-center justify-center rounded-full font-mono text-[13px] font-medium ${
              done ? "bg-neem text-sheet" : active ? "bg-terracotta text-sheet" : "border border-rule bg-paper-2 text-ink-2"
            }`}
            aria-hidden
          >
            {done ? <Check className="size-4" /> : step}
          </span>
          <ChevronDown className="size-5 text-ink-3 transition-transform [[open]_&]:rotate-180 group-open:rotate-180" aria-hidden />
        </div>
      </summary>
      <div className="mt-3 min-w-0 border-t border-rule/40 pt-3">{children}</div>
    </details>
  );
}

function WelcomeMic({ onText }: { onText: (text: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        const w = window as unknown as {
          SpeechRecognition?: new () => SpeechRec;
          webkitSpeechRecognition?: new () => SpeechRec;
        };
        const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
        if (!Ctor) return;
        const rec = new Ctor();
        rec.lang = "en-IN";
        rec.onresult = (ev) => {
          const text = ev.results?.[0]?.[0]?.transcript ?? "";
          if (text) onText(text);
        };
        try {
          rec.start();
        } catch {
          /* mic unavailable */
        }
      }}
      className="sahara-btn min-h-14 w-full rounded-btn border border-rule bg-sheet text-body font-bold text-ink focus-visible:outline-none focus-visible:shadow-focus"
    >
      Record welcome note with mic
    </button>
  );
}

type SpeechRec = {
  lang: string;
  start: () => void;
  onresult: ((ev: { results?: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
};