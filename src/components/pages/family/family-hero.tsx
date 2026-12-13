"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Video } from "lucide-react";
import { BilingualLine } from "@/components/hydrogen/bilingual";
import { PressSpring, Reveal } from "@/components/ui/motion-primitives";
import type { TranscriptLine } from "@/lib/types";

function CallWaveform({ playing }: { playing: boolean }) {
  const bars = [
    { h: "h-3", d: "0.05s" },
    { h: "h-5", d: "0.2s" },
    { h: "h-4", d: "0.12s" },
    { h: "h-2.5", d: "0.3s" },
    { h: "h-5", d: "0.18s" },
    { h: "h-3.5", d: "0.25s" },
  ];
  return (
    <span className="flex h-5 items-end gap-0.5 motion-reduce:opacity-80" aria-hidden>
      {bars.map((b) => (
        <span
          key={b.d}
          className={`w-1 rounded-full bg-terracotta ${b.h} ${playing ? "anim-wave-bar motion-safe:origin-bottom" : ""}`}
          style={playing ? { animationDelay: b.d } : { transform: "scaleY(0.35)" }}
        />
      ))}
    </span>
  );
}

export type FamilyHeroProps = {
  empty: boolean;
  minutes: number;
  exercisesDone: number;
  exercisesTotal: number;
  painRoman: string;
  completedLabel: string;
  transcript: TranscriptLine[];
};

export function FamilyHero({
  empty,
  minutes,
  exercisesDone,
  exercisesTotal,
  painRoman,
  completedLabel,
  transcript,
}: FamilyHeroProps) {
  const [playbackOpen, setPlaybackOpen] = useState(false);

  const excerpt = transcript
    .filter((t) => t.speaker === "elder" || t.speaker === "sahara")
    .slice(0, 6)
    .map((t) => `${t.speaker === "sahara" ? "Sahara" : "Papa ji"}: ${t.text}`)
    .join(" ");

  return (
    <Reveal>
      <section className="relative overflow-hidden rounded-[28px] border border-rule bg-sheet shadow-warm">
        <div className="grid min-h-[280px] min-w-0 lg:min-h-[320px] lg:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-center p-6 sm:p-8 lg:col-span-6 lg:p-10 xl:col-span-5">
            {!empty ? (
              <div className="mb-5 inline-flex w-fit items-center gap-2 self-start rounded-full border border-neem/20 bg-neem-50 px-3 py-1.5">
                <span className="size-2 rounded-full bg-neem" aria-hidden />
                <span className="text-caption font-bold uppercase tracking-wide text-neem-700">
                  Completed · {completedLabel}
                </span>
              </div>
            ) : null}

            <h1 className="font-display text-[28px] font-semibold leading-[1.08] tracking-tight text-ink sm:text-h2">
              {empty
                ? "Papa ji's first call is scheduled for tomorrow at 7:15 AM."
                : `Papa ji moved for ${minutes} minutes this morning.`}
            </h1>

            {empty ? (
              <p className="mt-3 text-lead text-ink-2">You can start a Video Companion session together now.</p>
            ) : (
              <>
                <p className="mt-3 text-body text-ink-2 sm:text-elder">
                  {exercisesDone} of {exercisesTotal} movements · Knee pain {painRoman} · in Hindi
                </p>
                <BilingualLine
                  roman={`Bahut accha, Papa ji — aaj ke ${exercisesTotal} movements ho gaye.`}
                  devanagari={`बहुत अच्छा, पापा जी — आज के ${exercisesTotal} मूवमेंट्स हो गए।`}
                  romanClassName="mt-2 text-caption text-ink-3"
                  devanagariClassName="text-caption"
                />
              </>
            )}

            <div className="mt-6 flex min-w-0 flex-col flex-wrap gap-3 sm:flex-row">
              <Link
                href="/app/video-call"
                className="inline-flex min-h-14 min-w-0 items-center justify-center gap-2.5 rounded-btn bg-terracotta px-6 text-[17px] font-bold text-sheet transition-colors hover:bg-terracotta-dark focus-visible:outline-none focus-visible:shadow-focus motion-safe:hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <Video className="size-5" aria-hidden />
                Open Video Companion
              </Link>
              {!empty ? (
                <PressSpring
                  type="button"
                  aria-expanded={playbackOpen}
                  onClick={() => setPlaybackOpen((v) => !v)}
                  className="inline-flex min-h-14 min-w-0 items-center justify-center gap-3 rounded-btn border border-ink/15 bg-sheet px-5 text-body font-bold text-ink hover:bg-paper-2 motion-safe:hover:-translate-y-0.5"
                >
                  <CallWaveform playing={playbackOpen} />
                  {playbackOpen ? "Hide call recap" : "Listen to this morning's call"}
                </PressSpring>
              ) : null}
            </div>

            {playbackOpen && excerpt ? (
              <div
                className="mt-4 rounded-tile border border-rule bg-paper p-3 text-body text-ink-2"
                role="region"
                aria-label="Morning call recap"
              >
                {excerpt}
              </div>
            ) : null}
            {playbackOpen && !excerpt ? (
              <p className="mt-3 text-body text-ink-3" role="status">
                A playback clip appears here when call recording is available. Today&apos;s summary is on WhatsApp.
              </p>
            ) : null}
          </div>

          <div className="relative min-h-[220px] min-w-0 lg:col-span-6 lg:min-h-0 xl:col-span-7">
            <div className="pointer-events-none absolute inset-0 z-10 hidden bg-gradient-to-r from-sheet via-sheet/70 to-transparent lg:block" />
            <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-sheet via-transparent to-transparent lg:hidden" />
            <Image
              src="/v4-media/papaji-gentle-mobility.png"
              alt="Papa ji during gentle mobility at home"
              fill
              className="object-cover object-[center_20%]"
              sizes="(max-width: 1024px) 100vw, 50vw"
              priority
            />
          </div>
        </div>
      </section>
    </Reveal>
  );
}