"use client";

import { useState } from "react";
import { LANGUAGES, LANGUAGE_CHOICES, type LanguageChoice } from "@/v4/live/languages";
import { ST, focusRing } from "@/components/pages/landing/shared";

/** BCP-47 tag per choice so screen readers and font fallback pick the right script. */
function langTag(choice: LanguageChoice): string | undefined {
  if (choice === "auto") return undefined;
  return choice === "od-IN" ? "or" : choice.split("-")[0];
}

/** 12-language native-script strip on stone; tap a pill to hear how Sahara greets Papa ji. */
export function LanguageStrip() {
  const [selected, setSelected] = useState<LanguageChoice>("auto");
  const meta = LANGUAGES.find((l) => l.code === selected);

  return (
    <section
      id="languages"
      aria-labelledby="landing-lang-title"
      className="border-y border-[var(--st-sand,#E6DDD2)] bg-[var(--st-stone,#F2ECE3)]"
    >
      <div className="mx-auto flex min-w-0 max-w-[1280px] flex-col gap-5 px-4 py-8 sm:px-8 md:py-10">
        <p
          id="landing-lang-title"
          className={`text-center text-[13px] font-medium uppercase leading-[18px] tracking-[1.2px] ${ST.grey}`}
        >
          12 languages · Switches mid-sentence automatically
        </p>
        <div
          role="group"
          aria-label="Supported languages"
          className="flex min-w-0 flex-wrap justify-center gap-2 sm:gap-3"
          data-testid="landing-lang-strip"
        >
          {LANGUAGE_CHOICES.map((opt) => {
            const active = opt.choice === selected;
            return (
              <button
                key={opt.choice}
                type="button"
                lang={langTag(opt.choice)}
                aria-pressed={active}
                aria-label={opt.choice === "auto" ? "Auto-detect language" : `${opt.native} (${opt.english})`}
                onClick={() => setSelected(opt.choice)}
                className={`${focusRing()} ${ST.indic} inline-flex min-h-12 items-center rounded-full border px-4 text-[15px] font-medium leading-5 transition-colors duration-150 ${
                  active
                    ? "border-[var(--st-terracotta,#D95D39)] bg-[var(--st-terracotta-soft,#FFEDE8)] text-[var(--st-terracotta-deep,#B34120)]"
                    : "border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] text-[var(--st-ink,#1A1917)] hover:bg-[var(--st-alabaster,#FAF7F2)]"
                }`}
              >
                {opt.native}
              </button>
            );
          })}
        </div>
        <p className={`min-h-7 text-center text-[17px] leading-7 ${ST.grey}`} aria-live="polite">
          {meta ? (
            <>
              Sahara greets:{" "}
              <span lang={langTag(meta.code)} className={`${ST.indic} font-semibold ${ST.ink}`}>
                {meta.hello}
              </span>
            </>
          ) : (
            "Auto follows whichever language Papa ji speaks — even when he switches mid-sentence."
          )}
        </p>
      </div>
    </section>
  );
}
