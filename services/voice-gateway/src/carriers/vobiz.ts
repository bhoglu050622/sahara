import { isLocale, type Locale } from "@/lib/content";
import { readClipBytes } from "../tts/clips";
import type { CallStartMeta, CarrierEvents, CarrierSession, PlayPayload } from "./types";
import { MULAW_CHUNK_BYTES, vobizCheckpoint, vobizClearAudio, vobizPlayAudioChunk, vobizStop } from "./vobiz-protocol";

type WsSend = (data: string) => void;

const CLEARED_AUDIO_WAIT_MS = 300;

export class VobizCarrierSession implements CarrierSession {
  private events: CarrierEvents | null = null;
  private streamId: string | null = null;
  private locale: Locale = "hi";
  private checkpointSeq = 0;
  private pendingAfterClear: PlayPayload[] = [];
  private awaitingCleared = false;
  private clearWaitTimer: ReturnType<typeof setTimeout> | null = null;
  hungUp = false;

  constructor(
    private readonly meta: CallStartMeta,
    private readonly wsSend: WsSend,
  ) {}

  attach(events: CarrierEvents): void {
    this.events = events;
    this.locale = isLocale(this.meta.persona ?? "") ? (this.meta.persona as Locale) : "hi";
  }

  /** Call when the Vobiz `start` event arrives on the socket. */
  onStreamStart(streamId: string): void {
    this.streamId = streamId;
    this.events?.onStart({ ...this.meta, carrier: "vobiz", encoding: "mulaw8k" });
  }

  onMediaPayload(base64Payload: string): void {
    const buf = Buffer.from(base64Payload, "base64");
    this.events?.onMedia({ encoding: "mulaw8k", payload: buf });
  }

  onDtmfDigit(digit: string): void {
    this.events?.onDtmf(digit);
  }

  onSocketClosed(): void {
    this.events?.onHangup();
  }

  play(payload: PlayPayload): void {
    if (!this.streamId) {
      console.warn("[sahara-gateway] vobiz play dropped: no streamId yet");
      return;
    }
    if (this.awaitingCleared) {
      this.pendingAfterClear.push(payload);
      return;
    }
    void this.playNow(payload);
  }

  private playNow(payload: PlayPayload): void {
    if (!this.streamId) return;
    if (payload.kind === "pcm") {
      void this.sendMulawChunks(payload.payload);
      return;
    }
    const bytes = readClipBytes(this.locale, payload.clipId, "ulaw");
    if (!bytes || bytes.length === 0) return;
    void this.sendMulawChunks(bytes);
  }

  private async sendMulawChunks(raw: Uint8Array | Buffer): Promise<void> {
    if (!this.streamId) return;
    const sid = this.streamId;
    for (let i = 0; i < raw.length; i += MULAW_CHUNK_BYTES) {
      const slice = raw.subarray(i, i + MULAW_CHUNK_BYTES);
      this.wsSend(vobizPlayAudioChunk(sid, slice));
    }
    const name = `utt-${++this.checkpointSeq}`;
    this.wsSend(vobizCheckpoint(sid, name));
  }

  clearAudio(): void {
    if (!this.streamId) return;
    this.awaitingCleared = true;
    if (this.clearWaitTimer) clearTimeout(this.clearWaitTimer);
    this.clearWaitTimer = setTimeout(() => this.onClearedAudio(), CLEARED_AUDIO_WAIT_MS);
    this.wsSend(vobizClearAudio(this.streamId));
  }

  /** Vobiz `clearedAudio` event — flush queued playAudio after barge-in. */
  onClearedAudio(): void {
    if (!this.awaitingCleared) return;
    this.awaitingCleared = false;
    if (this.clearWaitTimer) {
      clearTimeout(this.clearWaitTimer);
      this.clearWaitTimer = null;
    }
    const queue = this.pendingAfterClear.splice(0);
    for (const p of queue) this.playNow(p);
  }

  hangup(): void {
    if (this.hungUp || !this.streamId) return;
    this.hungUp = true;
    this.wsSend(vobizStop(this.streamId));
  }

  dispose(): void {
    if (this.clearWaitTimer) clearTimeout(this.clearWaitTimer);
    this.events = null;
    this.streamId = null;
    this.pendingAfterClear = [];
    this.awaitingCleared = false;
  }
}

export function inboundTrackIsCaller(track?: string): boolean {
  return !track || track === "inbound";
}