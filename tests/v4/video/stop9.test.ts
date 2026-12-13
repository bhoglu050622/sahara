import { describe, expect, it, vi } from "vitest";
import { STOP_BUDGET_MS } from "@/v4/contracts";
import {
  buildStop9Payload,
  measureStop9Latency,
  stopMediaSinks,
  withinStopBudget,
} from "@/v4/video/stop9";

describe("stop9 controller", () => {
  it("measures latency from arm time", () => {
    expect(measureStop9Latency(100, 180)).toBe(80);
    expect(withinStopBudget(299)).toBe(true);
    expect(withinStopBudget(STOP_BUDGET_MS)).toBe(false);
  });

  it("pauses all media sinks synchronously", () => {
    const a = { pause: vi.fn(), currentTime: 12 };
    const v = { pause: vi.fn() };
    stopMediaSinks([a, v]);
    expect(a.pause).toHaveBeenCalledTimes(1);
    expect(a.currentTime).toBe(0);
    expect(v.pause).toHaveBeenCalledTimes(1);
  });

  it("builds stop payload for events", () => {
    const payload = buildStop9Payload(42, "keyboard", "sess-1");
    expect(payload).toEqual({ latencyMs: 42, channel: "keyboard", sessionId: "sess-1" });
  });
});