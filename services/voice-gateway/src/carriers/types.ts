export type AudioEncoding = "mulaw8k" | "pcm16k";

export type AudioFrame = {
  encoding: AudioEncoding;
  payload: Uint8Array;
};

export type PlayPayload =
  | { kind: "clip"; clipId: string; text: string }
  | { kind: "pcm"; encoding: AudioEncoding; payload: Uint8Array };

export type CallStartMeta = {
  callId: string;
  elderId: string;
  carrier: "fake" | "browser" | "vobiz";
  encoding: AudioEncoding;
  persona?: string;
};

/** Outbound audio/control from the call runner to the carrier leg. */
export interface CarrierPort {
  play(payload: PlayPayload): void;
  clearAudio(): void;
  hangup(): void;
}

/** Inbound events from the carrier into the runner. */
export interface CarrierEvents {
  onStart(meta: CallStartMeta): void;
  onMedia(frame: AudioFrame): void;
  onDtmf(digit: string): void;
  onHangup(): void;
}

export interface CarrierSession extends CarrierPort {
  attach(events: CarrierEvents): void;
  dispose(): void;
}