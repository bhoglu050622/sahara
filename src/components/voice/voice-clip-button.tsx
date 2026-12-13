"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

type VoiceClipButtonProps = {
  /** Public paths such as /audio/hi-….mp3 */
  clips: string[];
  label?: string;
  durationLabel?: string;
  className?: string;
  dark?: boolean;
  onProgress?: (ratio: number) => void;
};

export function VoiceClipButton({
  clips,
  label,
  durationLabel,
  className,
  dark,
  onProgress,
}: VoiceClipButtonProps) {
  const { t } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);

  const stop = useCallback(() => {
    abortRef.current = true;
    const a = audioRef.current;
    if (a) {
      a.pause();
      a.currentTime = 0;
    }
    setPlaying(false);
    setIndex(0);
    onProgress?.(0);
  }, [onProgress]);

  useEffect(() => () => stop(), [stop]);

  const toggle = async () => {
    if (playing) {
      stop();
      return;
    }
    abortRef.current = false;
    if (!audioRef.current) audioRef.current = new Audio();
    const a = audioRef.current;
    setPlaying(true);
    for (let i = 0; i < clips.length; i++) {
      if (abortRef.current) break;
      const src = clips[i];
      if (!src) continue;
      setIndex(i);
      a.src = src;
      await new Promise<void>((resolve, reject) => {
        const onTime = () => {
          if (a.duration > 0) onProgress?.((i + a.currentTime / a.duration) / clips.length);
        };
        a.onended = () => {
          a.removeEventListener("timeupdate", onTime);
          resolve();
        };
        a.onerror = () => reject(new Error("audio"));
        a.ontimeupdate = onTime;
        void a.play().catch(reject);
      }).catch(() => {
        abortRef.current = true;
      });
    }
    stop();
  };

  const text = label ?? t("landing.listen");

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-md border px-4 text-left text-small font-semibold motion-safe:transition-colors",
        dark
          ? "border-call-line bg-call-surface text-call-text hover:bg-call-line/40"
          : "border-ink/20 bg-sheet text-ink hover:bg-paper-2",
        className,
      )}
      aria-pressed={playing}
      data-testid="voice-clip-button"
    >
      {playing ? <Square className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
      <span>
        {text}
        {durationLabel ? <span className="ml-2 font-mono text-caption font-normal text-ink-3">{durationLabel}</span> : null}
      </span>
      <span className="sr-only">{playing ? `clip ${index + 1} of ${clips.length}` : "play clips"}</span>
    </button>
  );
}