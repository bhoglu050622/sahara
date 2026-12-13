"use client";

import { detectLocale } from "@/v4/live/lang";
import { languageMeta, ttsToSarvam, type SarvamLangCode } from "@/v4/live/languages";
import ui from "@/v4/video/ui/video-ui.module.css";

/** BCP-47 tag for a caption line, from its script (so each line renders in the right font). */
export function captionLang(text: string, hint?: SarvamLangCode | null): SarvamLangCode {
  return ttsToSarvam(detectLocale(text, hint));
}

/** Two large live caption cards: what Papa ji said, and what Sahara said, each tagged with its own language. */
export function LiveCaptions({
  sahara,
  papa,
  hint,
}: {
  sahara: string;
  papa?: string;
  hint?: SarvamLangCode | null;
}) {
  const papaLang = papa ? captionLang(papa, hint) : null;
  const papaLangName = papaLang ? languageMeta(papaLang)?.english : null;
  return (
    <div className={ui.captions}>
      {papa ? (
        <div className={`${ui.captionCard} ${ui.captionPapa}`}>
          <span className={ui.captionWho}>Papa ji{papaLangName ? ` · ${papaLangName}` : ""}</span>
          <p className={ui.captionText} data-testid="caption-papa">
            <span className="sr-only">Papa ji: </span>
            <span lang={papaLang ?? undefined}>{papa}</span>
          </p>
        </div>
      ) : null}
      <div className={`${ui.captionCard} ${ui.captionSahara}`}>
        <span className={ui.captionWho} aria-hidden>
          Sahara coach
        </span>
        <p data-testid="video-subtitle" className={ui.captionText} aria-live="polite">
          <span className="sr-only">Sahara: </span>
          <span lang={captionLang(sahara, hint)}>{sahara}</span>
        </p>
      </div>
    </div>
  );
}
