import { afterEach, describe, expect, it, vi } from "vitest";
import { SarvamStt, type SarvamWsLike } from "../services/voice-gateway/src/stt/sarvam";

function fakeWs() {
  const handlers: Record<string, (arg?: unknown) => void> = {};
  const ws: SarvamWsLike & { fire: (e: string, a?: unknown) => void } = {
    readyState: 1,
    send: () => {},
    close: () => {},
    on: ((e: string, h: (arg?: unknown) => void) => {
      handlers[e] = h;
    }) as SarvamWsLike["on"],
    fire: (e, a) => handlers[e]?.(a),
  };
  return ws;
}

describe("Sarvam STT end-of-speech lag (feeds voice_to_voice_ms)", () => {
  afterEach(() => vi.useRealTimers());

  it("measures from speech_end_s on the audio clock to when the final arrives", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    const ws = fakeWs();
    const stt = new SarvamStt("hi", { apiKey: "k", connectWs: () => ws });
    const got: { text: string; endOfSpeechLagMs?: number }[] = [];
    stt.onHypothesis((h) => got.push(h));
    stt.reset();
    ws.fire("open");
    stt.pushAudio(new Uint8Array(160)); // stream starts at t=1_000_000
    vi.setSystemTime(1_000_000 + 2_900); // final arrives 2.9 s after stream start
    ws.fire(
      "message",
      Buffer.from(JSON.stringify({ event: "transcript.final", text: "हाँ जी", speech_end_s: 2.0 })),
    );
    expect(got[0]?.text).toBe("हाँ जी");
    expect(got[0]?.endOfSpeechLagMs).toBe(900);
  });
});
