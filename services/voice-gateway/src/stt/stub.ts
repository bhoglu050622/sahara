import type { SttAdapter, SttHypothesis, SttScriptLine } from "./types";

/** Offline STT: plays a fixed script on `tick(simMs)` — used by call-sim and unit tests. */
export class StubStt implements SttAdapter {
  readonly name = "stub";
  private handler: ((h: SttHypothesis) => void) | null = null;
  private cursor = 0;

  constructor(private readonly script: SttScriptLine[]) {}

  reset(): void {
    this.cursor = 0;
  }

  pushAudio(frame: Uint8Array): void {
    void frame;
  }

  onHypothesis(handler: (h: SttHypothesis) => void): void {
    this.handler = handler;
  }

  tick(simMs: number): void {
    if (!this.handler) return;
    while (this.cursor < this.script.length && this.script[this.cursor]!.atMs <= simMs) {
      const line = this.script[this.cursor]!;
      this.cursor += 1;
      if (line.interim) {
        this.handler({ text: line.interim, confidence: line.confidence ?? 0.85, isFinal: false });
      }
      if (line.final) {
        this.handler({ text: line.final, confidence: line.confidence ?? 0.92, isFinal: true });
      }
    }
  }

  close(): void {
    this.handler = null;
  }
}