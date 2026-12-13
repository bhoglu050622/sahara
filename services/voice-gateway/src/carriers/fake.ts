import type { AudioFrame, CallStartMeta, CarrierEvents, CarrierSession, PlayPayload } from "./types";

/** 8 kHz μ-law fake PSTN leg for call-sim and docker compose. */
export class FakeCarrierSession implements CarrierSession {
  private events: CarrierEvents | null = null;
  readonly clears: number[] = [];
  readonly plays: PlayPayload[] = [];
  hungUp = false;

  constructor(private readonly meta: CallStartMeta) {}

  attach(events: CarrierEvents): void {
    this.events = events;
    events.onStart(this.meta);
  }

  play(payload: PlayPayload): void {
    this.plays.push(payload);
  }

  clearAudio(): void {
    this.clears.push(Date.now());
  }

  hangup(): void {
    this.hungUp = true;
  }

  dispose(): void {
    this.events = null;
  }

  /** Sim injectors used by call-sim over WebSocket. */
  sendMedia(frame: AudioFrame): void {
    this.events?.onMedia(frame);
  }

  sendDtmf(digit: string): void {
    this.events?.onDtmf(digit);
  }

  sendHangup(): void {
    this.events?.onHangup();
  }
}