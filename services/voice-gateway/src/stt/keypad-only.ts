import type { SttAdapter } from "./types";

/** Spend guard tier: no streaming STT — keypad + red-flag on stored finals only. */
export class KeypadOnlyStt implements SttAdapter {
  readonly name = "keypad_only";

  reset(): void {}
  pushAudio(frame: Uint8Array): void {
    void frame;
  }
  onHypothesis(): void {}
  close(): void {}
}