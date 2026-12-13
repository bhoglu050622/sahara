"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Transcript } from "@/components/transcript";
import { activeTranscriptIndexAt, fetchDemoReplayManifest, type DemoReplayManifest } from "@/lib/client/replay";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";

export function ReplayPlayer() {
  const { t, pick } = useI18n();
  const [manifest, setManifest] = useState<DemoReplayManifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [ms, setMs] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const clockRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    fetchDemoReplayManifest(ac.signal)
      .then(setManifest)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "load failed"));
    return () => ac.abort();
  }, []);

  const stopClock = useCallback(() => {
    if (clockRef.current) {
      clearInterval(clockRef.current);
      clockRef.current = null;
    }
  }, []);

  const syncFromAudio = useCallback(() => {
    const el = audioRef.current;
    if (!el || !manifest) return;
    const tMs = Number.isFinite(el.currentTime) ? el.currentTime * 1000 : 0;
    setMs(tMs);
  }, [manifest]);

  const startVirtualClock = useCallback(() => {
    if (!manifest) return;
    stopClock();
    clockRef.current = setInterval(() => {
      setMs((prev) => {
        const next = prev + 200;
        if (next >= manifest.durationMs) {
          stopClock();
          setPlaying(false);
          return manifest.durationMs;
        }
        return next;
      });
    }, 200);
  }, [manifest, stopClock]);

  const play = useCallback(() => {
    if (!manifest) return;
    const el = audioRef.current;
    stopClock();
    setPlaying(true);
    if (el) {
      void el.play().then(
        () => {},
        () => startVirtualClock(),
      );
      return;
    }
    startVirtualClock();
  }, [manifest, stopClock, startVirtualClock]);

  const pause = useCallback(() => {
    stopClock();
    audioRef.current?.pause();
    setPlaying(false);
  }, [stopClock]);

  const reset = useCallback(() => {
    pause();
    setMs(0);
    if (audioRef.current) audioRef.current.currentTime = 0;
  }, [pause]);

  useEffect(() => () => stopClock(), [stopClock]);

  if (error) {
    return (
      <p className="text-small text-destructive" data-testid="demo-replay-error">
        {pick(`Replay could not load: ${error}`, `रीप्ले लोड नहीं हुआ: ${error}`)}
      </p>
    );
  }

  if (!manifest) {
    return <p className="text-small text-ink-2">{pick("Loading replay…", "रीप्ले लोड…")}</p>;
  }

  const activeIndex = activeTranscriptIndexAt(manifest.transcript, ms);
  const chip =
    manifest.kind === "simulated"
      ? pick(manifest.label.en, manifest.label.hi)
      : pick("Replay · consented recording", "रिप्ले · सहमति वाली रिकॉर्डिंग");

  return (
    <section
      className="flex flex-col gap-4 rounded-lg border border-border bg-sheet p-4"
      data-testid="demo-replay-player"
      aria-label={t("demo.replayTitle")}
    >
      <SimulatedReplayBanner kind={manifest.kind} label={manifest.label} pick={pick} />

      <p className="text-caption text-ink-2">
        {t("demo.replayPersona")}: {manifest.scenario}
      </p>

      <audio
        ref={audioRef}
        src={manifest.audioSrc}
        preload="metadata"
        onTimeUpdate={syncFromAudio}
        onEnded={() => {
          setPlaying(false);
          stopClock();
        }}
        className="sr-only"
        data-testid="demo-replay-audio"
      />

      <div className="flex flex-wrap items-center gap-2">
        {!playing ? (
          <button type="button" className={cn(buttonVariants({ variant: "default" }), "h-10")} onClick={play} data-testid="demo-replay-play">
            {pick("Play replay", "रीप्ले चलाएँ")}
          </button>
        ) : (
          <button type="button" className={cn(buttonVariants({ variant: "outline" }), "h-10")} onClick={pause} data-testid="demo-replay-pause">
            {pick("Pause", "रोकें")}
          </button>
        )}
        <button type="button" className={cn(buttonVariants({ variant: "ghost" }), "h-10")} onClick={reset} data-testid="demo-replay-reset">
          {pick("Restart", "शुरू से")}
        </button>
        <span className="text-caption font-semibold text-ink-2" data-testid="demo-replay-chip">
          {t("prototype.chip.replay")} · {chip}
        </span>
      </div>

      <div className="max-h-80 overflow-y-auto rounded-xs border border-rule bg-paper p-2">
        <Transcript variant="ledger" lines={manifest.transcript} elderLabel="Papa ji" activeIndex={activeIndex} autoScroll={playing} />
      </div>
    </section>
  );
}

function SimulatedReplayBanner({
  kind,
  label,
  pick,
}: {
  kind: DemoReplayManifest["kind"];
  label: DemoReplayManifest["label"];
  pick: (en: string, hi: string) => string;
}) {
  const text = kind === "simulated" ? pick(label.en, label.hi) : pick("Consented call replay", "सहमति वाली कॉल रीप्ले");
  return (
    <p
      className="rounded-xs border border-dhoop-400 bg-dhoop-100 px-3 py-2 text-small font-semibold text-ink"
      data-testid="demo-replay-simulated-label"
    >
      {text}
    </p>
  );
}