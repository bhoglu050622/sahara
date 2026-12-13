"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Ear, Globe, Languages } from "lucide-react";
import {
  LANGUAGE_CHOICES,
  languageMeta,
  type LanguageChoice,
  type SarvamLangCode,
} from "@/v4/live/languages";
import ui from "@/v4/video/ui/video-ui.module.css";

const SWITCH_FLASH_MS = 4000;

/** 12 tappable language pills (Auto + 11) in native script, as a compact grid. Works before and during the call. */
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
    <div role="radiogroup" aria-label="Language" data-testid="language-bar" className={`${ui.langGrid} ${className}`}>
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
            className={`${ui.langPill} ${active ? ui.langPillActive : ""}`}
          >
            {choice === "auto" ? <Globe className="size-4 shrink-0" aria-hidden /> : null}
            {native}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Live language pill, driven by the coach's real detection state:
 * "Switched to தமிழ் · Auto-detected" for a few seconds after Papa ji changes language,
 * then "Hearing தமிழ் · Auto-detected" (or "· Selected" when a language is pinned).
 */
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
  const how = choice === "auto" ? "Auto-detected" : "Selected";

  const key = switched ? `switch-${switches}` : now ? `hear-${now.code}` : pinned ? `pin-${pinned.code}` : "listen";

  return (
    <div className={`${ui.hearing} ${className}`} aria-live="polite" data-testid="hearing-pill">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={key}
          initial={{ opacity: 0, scale: 0.94, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: -4 }}
          transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
          className={`${ui.hearingPill} ${switched ? ui.hearingPillSwitched : ""}`}
        >
          {switched ? (
            <>
              <Languages className={ui.hearingIcon} aria-hidden />
              <span className={ui.hearingText} title={`Switched from ${before.english} to ${now.english}`}>
                Switched to <span lang={now.code} className={ui.native}>{now.native}</span>{" "}
                <span className={ui.hearingMeta}>· {how}</span>
              </span>
            </>
          ) : now ? (
            <>
              <Ear className={ui.hearingIcon} aria-hidden />
              <span className={ui.hearingText}>
                Hearing <span lang={now.code} className={ui.native}>{now.native}</span>{" "}
                <span className={ui.hearingMeta}>· {how}</span>
              </span>
            </>
          ) : pinned ? (
            <>
              <Globe className={ui.hearingIcon} aria-hidden />
              <span className={ui.hearingText}>
                Speaking <span lang={pinned.code} className={ui.native}>{pinned.native}</span>{" "}
                <span className={ui.hearingMeta}>· Selected</span>
              </span>
            </>
          ) : (
            <>
              <Ear className={ui.hearingIcon} aria-hidden />
              <span className={ui.hearingText}>
                Listening · any language <span className={ui.hearingMeta}>· Auto-detected</span>
              </span>
            </>
          )}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
