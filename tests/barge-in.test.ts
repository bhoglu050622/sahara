import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BargeInController } from "@/lib/conversation/barge-in";
import { BARGE_IN_CUT_DEADLINE_MS, shouldStopOnPartial } from "@/lib/conversation/stop-spotter";

describe("stop-spotter partial phrases", () => {
  it.each([
    "ruko",
    "bas",
    "ਰੁਕੋ",
    "ਬੱਸ",
    "stop",
    "रुको",
    "बस",
  ])("spots stop on partial %j", (phrase) => {
    expect(shouldStopOnPartial(phrase)).toBe(true);
  });

  it("does not stop on bas thoda sa dard", () => {
    expect(shouldStopOnPartial("bas thoda sa dard")).toBe(false);
  });
});

describe("BargeInController", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(5_000);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("cuts playback within 300 ms after partial stop", () => {
    const cuts: number[] = [];
    const ctrl = new BargeInController(() => cuts.push(Date.now()));
    const t0 = Date.now();
    ctrl.onPartial("ruko", t0);
    vi.advanceTimersByTime(BARGE_IN_CUT_DEADLINE_MS);
    expect(cuts).toHaveLength(1);
    expect(cuts[0]! - t0).toBeLessThanOrEqual(BARGE_IN_CUT_DEADLINE_MS);
  });

  it("cuts without scheduling past the 300 ms deadline", () => {
    const delays: number[] = [];
    const t0 = 12_345;
    vi.setSystemTime(t0);
    const ctrl = new BargeInController(() => delays.push(Date.now() - t0));
    ctrl.onPartial("stop", t0);
    expect(delays[0]).toBe(0);
    expect(delays[0]).toBeLessThanOrEqual(BARGE_IN_CUT_DEADLINE_MS);
  });
});