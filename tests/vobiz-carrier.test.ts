import { describe, expect, it, vi } from "vitest";
import {
  MULAW_CHUNK_BYTES,
  parseVobizInbound,
  vobizClearAudio,
  vobizPlayAudioChunk,
  vobizStop,
} from "../services/voice-gateway/src/carriers/vobiz-protocol";
import { VobizCarrierSession } from "../services/voice-gateway/src/carriers/vobiz";

describe("Vobiz stream protocol", () => {
  it("round-trips playAudio and control frames", () => {
    const payload = new Uint8Array(MULAW_CHUNK_BYTES).fill(0xff);
    const play = JSON.parse(vobizPlayAudioChunk("stream-1", payload)) as {
      event: string;
      media: { contentType: string; sampleRate: number };
    };
    expect(play.event).toBe("playAudio");
    expect(play.media.contentType).toBe("audio/x-mulaw");
    expect(play.media.sampleRate).toBe(8000);
    expect(JSON.parse(vobizClearAudio("stream-1")).event).toBe("clearAudio");
    expect(JSON.parse(vobizStop("stream-1")).event).toBe("stop");
  });

  it("parses start and media events from fixtures", () => {
    const start = parseVobizInbound(
      JSON.stringify({
        event: "start",
        start: { callId: "c1", streamId: "s1", mediaFormat: { encoding: "audio/x-mulaw", sampleRate: 8000 } },
      }),
    );
    expect(start?.event).toBe("start");
    const media = parseVobizInbound(
      JSON.stringify({ event: "media", media: { track: "inbound", payload: Buffer.from("aa", "hex").toString("base64") } }),
    );
    expect(media?.event).toBe("media");
  });
});

describe("VobizCarrierSession", () => {
  it("sends stop on hangup after stream start", () => {
    const sent: string[] = [];
    const carrier = new VobizCarrierSession(
      { callId: "call-1", elderId: "e1", carrier: "vobiz", encoding: "mulaw8k" },
      (d) => sent.push(d),
    );
    carrier.attach({
      onStart: () => {},
      onMedia: () => {},
      onDtmf: () => {},
      onHangup: () => {},
    });
    carrier.onStreamStart("sid-9");
    carrier.hangup();
    expect(sent.some((s) => JSON.parse(s).event === "stop")).toBe(true);
  });

  it("forwards inbound μ-law to onMedia", () => {
    const frames: number[] = [];
    const carrier = new VobizCarrierSession(
      { callId: "call-2", elderId: "e1", carrier: "vobiz", encoding: "mulaw8k" },
      vi.fn(),
    );
    carrier.attach({
      onStart: () => {},
      onMedia: (f) => frames.push(f.payload.length),
      onDtmf: () => {},
      onHangup: () => {},
    });
    carrier.onMediaPayload(Buffer.from("abcd", "hex").toString("base64"));
    expect(frames).toEqual([2]);
  });
});