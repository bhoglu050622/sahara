"use client";

import { detectLocale } from "@/v4/live/lang";
import { ttsToSarvam, type SarvamLangCode } from "@/v4/live/languages";

/** BCP-47 tag for a caption line, from its script (so each line renders in the right font). */
export function captionLang(text: string, hint?: SarvamLangCode | null): SarvamLangCode {
  return ttsToSarvam(detectLocale(text, hint));
}

/** Two-line live captions: what Papa ji said, and what Sahara said, each tagged with its own language. */
export function LiveCaptions({
  sahara,
  papa,
  hint,
}: {
  sahara: string;
  papa?: string;
  hint?: SarvamLangCode | null;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      {papa ? (
        <p className="text-[15px] leading-snug text-stage-text-2" data-testid="caption-papa">
          <span className="mr-1.5 font-semibold text-dhoop">Papa ji:</span>
          <span lang={captionLang(papa, hint)}>{papa}</span>
        </p>
      ) : null}
      <p
        data-testid="video-subtitle"
        className="text-[clamp(18px,4.2vw,21px)] font-semibold leading-snug text-stage-text"
        aria-live="polite"
      >
        <span className="mr-1.5 text-terracotta">Sahara:</span>
        <span lang={captionLang(sahara, hint)}>{sahara}</span>
      </p>
    </div>
  );
}
