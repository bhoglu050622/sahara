export type SttHypothesis = {
  text: string;
  confidence?: number;
  isFinal: boolean;
  /** Extra n-best strings when the provider returns them. */
  alternatives?: string[];
  /** ms between the end of the elder's speech (provider VAD) and this final transcript. */
  endOfSpeechLagMs?: number;
  /** BCP-47 language the provider detected (Sarvam saaras auto-detect), e.g. "ta-IN". */
  language?: string;
};

export interface SttAdapter {
  readonly name: string;
  reset(): void;
  /** Ingest one 8 kHz frame (μ-law or PCM depending on carrier). */
  pushAudio(frame: Uint8Array): void;
  /** Deterministic stub: advance scripted transcripts by simulated clock (ms). */
  tick?(simMs: number): void;
  onHypothesis(handler: (h: SttHypothesis) => void): void;
  /** Provider connection failed, errored fatally or closed unexpectedly: the call can switch to the Gemini Live fallback. */
  onFailure?(handler: (reason: string) => void): void;
  close(): void;
}

export type SttScriptLine = {
  atMs: number;
  interim?: string;
  final?: string;
  confidence?: number;
};