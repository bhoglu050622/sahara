import { STOP_BUDGET_MS } from "@/v4/contracts";
import type { Stop9Payload } from "@/v4/contracts";

export type MediaSink = { pause: () => void; currentTime?: number };

export function stopMediaSinks(sinks: Iterable<MediaSink | null | undefined>): void {
  for (const sink of sinks) {
    if (!sink) continue;
    try {
      sink.pause();
      if ("currentTime" in sink && typeof sink.currentTime === "number") {
        sink.currentTime = 0;
      }
    } catch {
      /* ignore */
    }
  }
}

/** Round-trip latency from arm time to stop actions (synchronous media pause). */
export function measureStop9Latency(armedAtMs: number, nowMs: number): number {
  return Math.max(0, Math.round(nowMs - armedAtMs));
}

export function withinStopBudget(latencyMs: number): boolean {
  return latencyMs < STOP_BUDGET_MS;
}

export function buildStop9Payload(
  latencyMs: number,
  channel: Stop9Payload["channel"],
  sessionId: string,
): Stop9Payload {
  return { latencyMs, channel, sessionId };
}

/** Pre-rendered safety line played on Stop 9 / ruko (canned on purpose: zero network, zero model latency). */
export const STOP_CLIP_PROMPT_ID = "alert.stop_now";

export type FlushableSink = { flush: () => number | void };

/**
 * Hard stop for live audio: flush every streaming player first (Gemini Live PCM queue),
 * then pause media elements. Returns elapsed ms; budget is < 50 ms for the flush.
 */
export function hardStopLiveAudio(
  players: Iterable<FlushableSink | null | undefined>,
  sinks: Iterable<MediaSink | null | undefined> = [],
  now: () => number = () => performance.now(),
): number {
  const t0 = now();
  for (const p of players) {
    try {
      p?.flush();
    } catch {
      /* ignore */
    }
  }
  stopMediaSinks(sinks);
  return Math.max(0, now() - t0);
}

export const LIVE_FLUSH_BUDGET_MS = 50;
