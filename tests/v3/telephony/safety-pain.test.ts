import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetStore, updateStore, readStore } from "@/lib/server/store";
import { reseedV3Canonical } from "@/v3/core/seed-v3";
import { DEMO_IDS } from "@/lib/auth/constants";
import { clearTelephonyForTests, saveFlowState } from "@/v3/telephony/persist";
import { deliverInput } from "@/v3/telephony/deliver";
import { passthruShould302 } from "@/v3/telephony/exotel-handlers";
import { startFlow } from "@/v3/domain/flow";
import { stubPlanForElder } from "@/v3/domain/plan";
import type { FlowOutput } from "@/v3/contracts";

describe("red flag and pain passthru branches", () => {
  beforeAll(() => {
    reseedV3Canonical();
  });

  beforeEach(() => {
    clearTelephonyForTests();
  });

  it("red flag via speech emits redflag.detected", async () => {
    const plan = stubPlanForElder(DEMO_IDS.elder, "2026-12-11");
    const callId = "rf-call";
    updateStore((d) => {
      d.calls!.push({
        id: callId,
        elderId: DEMO_IDS.elder,
        carrier: "fake",
        planId: plan.id,
        phase: "in_session",
        startedAt: new Date().toISOString(),
        reason: "manual",
      });
    });
    saveFlowState(callId, startFlow(plan, callId).next);
    const out = await deliverInput(
      callId,
      { type: "speech", text: "seene mein dard", final: true },
      "fake",
    );
    expect(out.next.phase).toBe("red_flag");
    const events = readStore().callEvents ?? [];
    expect(events.some((e) => e.kind === "redflag.detected")).toBe(true);
    expect(passthruShould302(out)).toBe(true);
  });

  it("pain 5 → 302 branch", () => {
    const out: FlowOutput = {
      next: {
        ...startFlow(stubPlanForElder(DEMO_IDS.elder, "2026-12-11"), "p5").next,
        painScore: 5,
        stopReason: "pain_cancel",
        phase: "rest",
      },
      say: [],
      expect: "none",
      events: [],
      timers: [],
      hangup: true,
    };
    expect(passthruShould302(out)).toBe(true);
  });

  it("pain 4 does not 302 on its own", () => {
    const base = startFlow(stubPlanForElder(DEMO_IDS.elder, "2026-12-11"), "p4");
    const out: FlowOutput = {
      ...base,
      next: { ...base.next, painScore: 4 },
      events: [{ kind: "pain.scored", data: { score: 4 } }],
    };
    expect(passthruShould302(out)).toBe(false);
  });
});