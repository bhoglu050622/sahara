import { mulawToPcm16 } from "./audio/mulaw";
import { moodFrom } from "@/v3/domain/flow";

export type UtteranceMetrics = {
  wordsPerSec?: number;
  rmsDb?: number;
  pauseRatio?: number;
};

export function accumulateRmsDb(frames: Uint8Array[]): number | undefined {
  if (frames.length === 0) return undefined;
  let sumSq = 0;
  let n = 0;
  for (const frame of frames) {
    const pcm = mulawToPcm16(frame);
    for (let i = 0; i < pcm.length; i++) {
      const norm = pcm[i]! / 32768;
      sumSq += norm * norm;
      n++;
    }
  }
  if (n === 0) return undefined;
  const rms = Math.sqrt(sumSq / n);
  if (rms <= 0) return -60;
  return 20 * Math.log10(rms);
}

export function wordsPerSec(text: string, durationMs: number): number | undefined {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0 || durationMs <= 0) return undefined;
  return words / (durationMs / 1000);
}

export function moodFromUtterance(
  text: string,
  metrics: UtteranceMetrics,
  feelDigit?: 1 | 2 | 3,
) {
  return moodFrom({
    feelDigit,
    wordsPerSec: metrics.wordsPerSec,
    rmsDb: metrics.rmsDb,
    pauseRatio: metrics.pauseRatio,
  });
}