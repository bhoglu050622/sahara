import { describe, expect, it } from "vitest";
import { CALM_CHECK_DELAY_MS, KEYS } from "@/v3/contracts";
import { startFlow, stepFlow } from "@/v3/domain/flow";
import { stubPlanForElder } from "@/v3/domain/plan";

describe("flow stub (Agent A)", () => {
  it("honours keypad 9 → stopped, stop.keypad, calm_check 30s", () => {
    const plan = stubPlanForElder("demo-elder-papa-ji", "2026-12-11");
    const started = startFlow(plan, "call-test-1");
    const out = stepFlow(started.next, { type: "dtmf", digit: KEYS.STOP });
    expect(out.next.phase).toBe("stopped");
    expect(out.events.some((e) => e.kind === "stop.keypad")).toBe(true);
    expect(out.timers).toEqual([{ name: "calm_check", ms: CALM_CHECK_DELAY_MS }]);
  });
});