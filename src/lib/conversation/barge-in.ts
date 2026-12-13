import { BARGE_IN_CUT_DEADLINE_MS, shouldStopOnPartial } from "./stop-spotter";

export type CutPlayback = () => void;

/** Cuts Sahara TTS when a partial transcript matches the model-free stop spotter. */
export class BargeInController {
  private lastCutAt = 0;

  constructor(private readonly cut: CutPlayback) {}

  /** Returns true when playback was cut. `nowMs` is for tests with fake clocks. */
  onPartial(transcript: string, nowMs: number = Date.now()): boolean {
    if (!shouldStopOnPartial(transcript)) return false;
    if (nowMs - this.lastCutAt < 40) return true;
    this.lastCutAt = nowMs;
    this.cut();
    return true;
  }
}

export { BARGE_IN_CUT_DEADLINE_MS };