"use client";

import Image from "next/image";
import { Reveal } from "@/components/ui/motion-primitives";
import { VoiceWaveform } from "@/components/hydrogen/voice-waveform";
import { elderSeed } from "@/lib/elder/view-model";
import { useI18n } from "@/components/i18n-provider";

export function SessionHeader({ speaking = false, active = false }: { speaking?: boolean; active?: boolean }) {
  const { pick } = useI18n();
  const weekLabel = pick("Week 3 · Knee & Mobility", "सप्ताह 3 · घुटना और चलना");

  return (
    <Reveal className="mx-auto mb-6 min-w-0 max-w-[560px]">
      <header className="min-w-0 space-y-3">
        <p className="text-elder text-ink-2">{weekLabel}</p>
        {active ? (
          <div className="rounded-tile border border-rule bg-paper-2 px-4 py-3">
            <p className="font-display text-title font-semibold leading-snug text-ink">
              <span lang="en">Seated knee lift</span>
              <span aria-hidden> · </span>
              <span lang="hi">घुटना उठाएँ</span>
            </p>
            <p className="mt-1 text-elder text-ink-2">
              {pick("Movement 2 of 4", "कसरत 2 / 4")}
            </p>
          </div>
        ) : null}
        <h1 className="font-display text-[clamp(1.75rem,6vw,2.5rem)] font-semibold leading-snug text-ink">
          {pick("Today's exercise", "आज की कसरत")}
        </h1>
        <p className="text-elder leading-relaxed text-ink-2">
          {pick(
            "Speak when the mic is on. The big buttons are only a backup.",
            "माइक चालू हो तो बोलकर जवाब दीजिए। बड़े बटन सिर्फ़ बैकअप हैं।",
          )}
        </p>
        <div className="flex min-w-0 items-center gap-3 rounded-card border border-rule bg-sheet p-3 shadow-warm">
          <CompanionAvatar speaking={speaking} />
          <div className="min-w-0 flex-1">
            <p className="text-elder font-semibold text-ink">{pick("Sahara", "सहारा")}</p>
            <p className="truncate text-elder text-ink-2">
              {pick("Dr. Neha's chair routine", "डॉ. नेहा की कुर्सी वाली कसरत")}
            </p>
            <VoiceWaveform active={speaking} label={pick("Sahara speaking", "सहारा बोल रही है")} className="mt-2 max-w-[12rem]" />
          </div>
          <p className="shrink-0 text-right font-mono text-elder tabular-nums text-ink-2" aria-hidden>
            {elderSeed.exercises.done}/{elderSeed.exercises.total}
          </p>
        </div>
      </header>
    </Reveal>
  );
}

function CompanionAvatar({ speaking }: { speaking: boolean }) {
  return (
    <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-tile border border-rule bg-paper-2">
      <Image
        src="/v4-media/companion-poster.jpg"
        alt=""
        width={64}
        height={64}
        className="size-full object-cover"
        sizes="64px"
        priority
      />
      {speaking ? (
        <span className="absolute inset-0 ring-2 ring-inset ring-terracotta/60 motion-safe:animate-pulse" aria-hidden />
      ) : null}
    </span>
  );
}