import { describe, expect, it, vi } from "vitest";
import { VobizCarrierSession } from "../src/carriers/vobiz";

describe("Vobiz clearedAudio wait (P1-10)", () => {
  it("queues play after clearAudio until clearedAudio", () => {
    vi.useFakeTimers();
    const sent: string[] = [];
    const carrier = new VobizCarrierSession(
      { callId: "c1", elderId: "e1", carrier: "vobiz", encoding: "mulaw8k" },
      (d) => sent.push(d),
    );
    carrier.attach({
      onStart: () => {},
      onMedia: () => {},
      onDtmf: () => {},
      onHangup: () => {},
    });
    carrier.onStreamStart("stream-1");
    carrier.clearAudio();
    expect(sent.some((s) => s.includes("clearAudio"))).toBe(true);
    carrier.play({ kind: "clip", clipId: "greeting.open", text: "hi" });
    const playBefore = sent.filter((s) => s.includes("playAudio")).length;
    expect(playBefore).toBe(0);
    carrier.onClearedAudio();
    const playAfter = sent.filter((s) => s.includes("playAudio")).length;
    expect(playAfter).toBeGreaterThan(0);
    vi.useRealTimers();
  });

  it("flushes queued play after 300 ms if clearedAudio never arrives", () => {
    vi.useFakeTimers();
    const sent: string[] = [];
    const carrier = new VobizCarrierSession(
      { callId: "c2", elderId: "e1", carrier: "vobiz", encoding: "mulaw8k" },
      (d) => sent.push(d),
    );
    carrier.onStreamStart("stream-2");
    carrier.clearAudio();
    carrier.play({ kind: "clip", clipId: "gentle.user_stop", text: "stop" });
    vi.advanceTimersByTime(301);
    expect(sent.some((s) => s.includes("playAudio"))).toBe(true);
    vi.useRealTimers();
  });
});