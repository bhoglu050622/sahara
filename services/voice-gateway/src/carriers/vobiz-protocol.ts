/** Vobiz bidirectional stream JSON (μ-law 8 kHz) — see vobiz.ai/docs/xml/stream/stream-events */

export type VobizInbound =
  | { event: "start"; start: { callId: string; streamId: string; mediaFormat?: { encoding?: string; sampleRate?: number } } }
  | {
      event: "media";
      streamId?: string;
      media: { track?: string; payload: string };
    }
  | { event: "dtmf"; streamId?: string; digit?: string; dtmf?: { digit?: string } }
  | { event: "clearedAudio"; streamId?: string }
  | { event: "playedStream"; name?: string };

export function parseVobizInbound(raw: string): VobizInbound | null {
  try {
    return JSON.parse(raw) as VobizInbound;
  } catch {
    return null;
  }
}

export function vobizPlayAudioChunk(streamId: string, mulawPayload: Uint8Array): string {
  return JSON.stringify({
    event: "playAudio",
    streamId,
    media: {
      contentType: "audio/x-mulaw",
      sampleRate: 8000,
      payload: Buffer.from(mulawPayload).toString("base64"),
    },
  });
}

export function vobizCheckpoint(streamId: string, name: string): string {
  return JSON.stringify({ event: "checkpoint", streamId, name });
}

export function vobizClearAudio(streamId: string): string {
  return JSON.stringify({ event: "clearAudio", streamId });
}

export function vobizStop(streamId: string): string {
  return JSON.stringify({ event: "stop", streamId });
}

/** 20 ms @ 8 kHz μ-law = 160 bytes per chunk. */
export const MULAW_CHUNK_BYTES = 160;