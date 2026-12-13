"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Ear, Globe, Repeat2 } from "lucide-react";
import {
  LANGUAGE_CHOICES,
  languageMeta,
  type LanguageChoice,
  type SarvamLangCode,
} from "@/v4/live/languages";

const SWITCH_FLASH_MS = 4000;

/** 12 tappable language pills (Auto + 11) in native script. Works before and during the call. */
export function LanguageBar({
  value,
  onChange,
  className = "",
}: {
  value: LanguageChoice;
  onChange: (choice: LanguageChoice) => void;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Language"
      data-testid="language-bar"
      className={`flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {LANGUAGE_CHOICES.map(({ choice, native, english }) => {
        const active = choice === value;
        return (
          <button
            key={choice}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={choice === "auto" ? "Auto: any language" : `${english} · ${native}`}
            title={english}
            lang={choice === "auto" ? "en" : choice}
            data-testid={`lang-${choice}`}
            onClick={() => onChange(choice)}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[16px] font-semibold transition-colors ${
              active
                ? "border-terracotta bg-terracotta text-white shadow-[0_6px_18px_-8px_rgba(185,71,27,0.8)]"
                : "border-stage-line bg-stage-surface text-stage-text hover:border-stage-text-2/50"
            }`}
          >
            {choice === "auto" ? <Globe className="size-4" aria-hidden /> : null}
            {native}
          </button>
        );
      })}
    </div>
  );
}

/** "Hearing: தமிழ்" — flips to "Switched हिन्दी → தமிழ்" for a few seconds when Papa ji changes language. */
export function HearingPill({
  detected,
  previous,
  switches,
  choice,
  className = "",
}: {
  detected: SarvamLangCode | null;
  previous: SarvamLangCode | null;
  switches: number;
  choice: LanguageChoice;
  className?: string;
}) {
  // The "Switched" flash lasts until the timer marks this switch as seen.
  const [seenSwitches, setSeenSwitches] = useState(0);
  const flashing = switches > seenSwitches;

  useEffect(() => {
    if (switches === 0) return;
    const id = window.setTimeout(() => setSeenSwitches(switches), SWITCH_FLASH_MS);
    return () => window.clearTimeout(id);
  }, [switches]);

  const now = languageMeta(detected);
  const before = languageMeta(previous);
  const pinned = choice === "auto" ? null : languageMeta(choice);
  const switched = flashing && now && before && before.code !== now.code;

  const key = switched ? `switch-${switches}` : now ? `hear-${now.code}` : pinned ? `pin-${pinned.code}` : "listen";

  return (
    <div className={`min-w-0 ${className}`} aria-live="polite" data-testid="hearing-pill">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={key}
          initial={{ opacity: 0, scale: 0.9, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -6 }}
          transition={{ type: "spring", stiffness: 420, damping: 28 }}
          className={`inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border px-4 text-[15px] font-semibold ${
            switched ? "border-dhoop bg-dhoop/20 text-stage-text" : "border-neem/60 bg-neem/15 text-stage-text"
          }`}
        >
          {switched ? (
            <>
              <Repeat2 className="size-4 shrink-0 text-dhoop" aria-hidden />
              <span className="truncate">
                Switched <span lang={before.code}>{before.native}</span> →{" "}
                <span lang={now.code}>{now.native}</span>
              </span>
            </>
          ) : now ? (
            <>
              <Ear className="size-4 shrink-0 text-neem" aria-hidden />
              <span className="truncate">
                Hearing: <span lang={now.code}>{now.native}</span>
              </span>
            </>
          ) : pinned ? (
            <>
              <Globe className="size-4 shrink-0 text-neem" aria-hidden />
              <span className="truncate">
                Speaking <span lang={pinned.code}>{pinned.native}</span>
              </span>
            </>
          ) : (
            <>
              <Ear className="size-4 shrink-0 text-neem" aria-hidden />
              <span className="truncate">Listening · any language</span>
            </>
          )}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
