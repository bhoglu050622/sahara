import { downsample16kTo8k } from "../audio/resample";
import { pcm16ToMulaw } from "../audio/mulaw";
import type { CallStartMeta, CarrierEvents, CarrierSession, PlayPayload } from "./types";

/** Browser softphone leg: 16 kHz PCM in, 8 kHz μ-law to the STT pipeline. */
export class BrowserCarrierSession implements CarrierSession {
  private events: CarrierEvents | null = null;
  readonly plays: PlayPayload[] = [];

  constructor(private readonly meta: Omit<CallStartMeta, "carrier" | "encoding">) {}

  attach(events: CarrierEvents): void {
    this.events = events;
    events.onStart({ ...this.meta, carrier: "browser", encoding: "pcm16k" });
  }

  play(payload: PlayPayload): void {
    this.plays.push(payload);
  }

  clearAudio(): void {}
  hangup(): void {}

  dispose(): void {
    this.events = null;
  }

  sendPcm16k(pcm: Int16Array): void {
    const down = downsample16kTo8k(pcm);
    const mulaw = pcm16ToMulaw(down);
    this.events?.onMedia({ encoding: "mulaw8k", payload: mulaw });
  }

  sendUtteranceFrame(): void {
    /* placeholder: browser sends JSON utterances in gateway mode (WP-18) */
  }

  sendDtmf(digit: string): void {
    this.events?.onDtmf(digit);
  }

  sendHangup(): void {
    this.events?.onHangup();
  }
}