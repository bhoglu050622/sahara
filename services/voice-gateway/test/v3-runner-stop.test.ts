import { describe, expect, it, vi } from "vitest";
import type { CarrierPort, CallStartMeta } from "../src/carriers/types";
import type { SttAdapter } from "../src/stt/types";
import { V3CallRunner, assertV3StopClearWithin } from "../src/v3-runner";
import { CALM_CHECK_DELAY_MS, type FlowOutput } from "@/v3/contracts";
import { renderPrompt } from "@/v3/domain/prompts";

function stubStt(): SttAdapter {
  return {
    name: "stub",
    reset: () => {},
    onHypothesis: () => {},
    pushAudio: () => {},
    close: () => {},
  };
}

function fakeCarrier(): CarrierPort & { cleared: number; plays: number } {
  const c = {
    cleared: 0,
    plays: 0,
    play() {
      c.plays += 1;
    },
    clearAudio() {
      c.cleared += 1;
    },
    hangup() {},
  };
  return c;
}

const meta: CallStartMeta = {
  callId: "stop-latency-call",
  elderId: "elder-1",
  carrier: "vobiz",
  encoding: "mulaw8k",
  persona: "hi",
};

const bootOutput: FlowOutput = {
  next: {
    callId: meta.callId,
    plan: {
      id: "plan-1",
      elderId: meta.elderId,
      date: "2026-12-11",
      lang: "hi",
      source: "general",
      steps: ["greeting"],
      exercises: [],
      adjustments: [],
      medicineIds: [],
      memoryCheck: false,
      createdAt: new Date().toISOString(),
    },
    phase: "in_session",
    stepIndex: 0,
    exerciseIndex: 0,
    rep: 0,
    expect: "yes_no",
    calmTries: 0,
  },
  say: [{ promptId: "v3.greet", text: renderPrompt("v3.greet", "hi") }],
  expect: "yes_no",
  events: [],
  timers: [],
  hangup: false,
};

describe("V3CallRunner fast stop", () => {
  it("clears audio within 300ms while web input is slow", async () => {
    const now = 1_000;
    const delayed: FlowOutput = {
      ...bootOutput,
      next: { ...bootOutput.next, phase: "stopped", expect: "none" },
      say: [
        { promptId: "v3.stop", text: renderPrompt("v3.stop", "hi") },
        { promptId: "v3.in30", text: renderPrompt("v3.in30", "hi") },
      ],
      timers: [{ name: "calm_check", ms: CALM_CHECK_DELAY_MS }],
      expect: "none",
    };
    const deliverInput = vi.fn(
      () =>
        new Promise<FlowOutput>((resolve) => {
          setTimeout(() => resolve(delayed), 8_000);
        }),
    );
    const carrier = fakeCarrier();
    const runner = new V3CallRunner({
      now: () => now,
      startFlow: async () => ({ callId: meta.callId, output: bootOutput }),
      deliverInput,
    });
    await runner.begin(meta, carrier, stubStt());
    runner.onDtmf("9");
    assertV3StopClearWithin(runner.metrics, 300);
    expect(carrier.cleared).toBe(1);
    expect(carrier.plays).toBeGreaterThan(0);
    expect(deliverInput).toHaveBeenCalled();
  });

  it("still plays local stop when web input rejects", async () => {
    const carrier = fakeCarrier();
    const runner = new V3CallRunner({
      startFlow: async () => ({ callId: meta.callId, output: bootOutput }),
      deliverInput: async () => {
        throw new Error("web down");
      },
    });
    await runner.begin(meta, carrier, stubStt());
    runner.onDtmf("9");
    await new Promise((r) => setTimeout(r, 50));
    expect(carrier.cleared).toBe(1);
    expect(carrier.plays).toBeGreaterThanOrEqual(1);
  });
});