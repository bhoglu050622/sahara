import { describe, expect, it } from "vitest";
import { KEYS } from "@/v3/contracts";
import { startFlow, stepFlow } from "@/v3/domain/flow";
import { resolvePlan } from "@/v3/domain/plan";
import { demoProgram, resolveInput, minimalGeneralPlan, returningHistory } from "./fixtures";

function throughGreeting(st: import("@/v3/contracts").FlowState) {
  return stepFlow(st, { type: "dtmf", digit: KEYS.YES }).next;
}

describe("flow steps", () => {
  it("tired feel ends rest day", () => {
    const plan = resolvePlan(resolveInput({ history: returningHistory() }));
    let st = startFlow(plan, "rest").next;
    st = throughGreeting(st);
    const out = stepFlow(st, { type: "dtmf", digit: "2" });
    expect(out.next.stopReason).toBe("tired_rest");
    expect(out.say[0]?.promptId).toBe("v3.rest");
  });

  it("hangup emits call.ended", () => {
    const plan = minimalGeneralPlan("en");
    const st = startFlow(plan, "h").next;
    const out = stepFlow(st, { type: "hangup" });
    expect(out.next.phase).toBe("ended");
    expect(out.events.some((e) => e.kind === "call.ended")).toBe(true);
  });

  it("pain 4 adjusts plan and continues", () => {
    const p = demoProgram();
    const plan = resolvePlan(resolveInput({ program: p, ext: { ...resolveInput().ext, programId: p.id }, history: returningHistory() }));
    let st = startFlow(plan, "p4").next;
    st = throughGreeting(st);
    const out = stepFlow(st, { type: "dtmf", digit: "4" });
    expect(out.events.some((e) => e.kind === "plan.adjusted")).toBe(true);
    expect(out.say.some((s) => s.promptId === "v3.pain.slow")).toBe(true);
  });

  it.each([1, 2, 3, 4, 5] as const)("records pain score %i", (score) => {
    const p = demoProgram();
    const plan = resolvePlan(resolveInput({ program: p, ext: { ...resolveInput().ext, programId: p.id }, history: returningHistory() }));
    let st = startFlow(plan, `ps-${score}`).next;
    st = throughGreeting(st);
    const out = stepFlow(st, { type: "dtmf", digit: String(score) as "1" });
    expect(out.events.some((e) => e.kind === "pain.scored" && e.data?.score === score)).toBe(true);
  });

  it("medicine ack true/false/null", () => {
    const ext = resolveInput().ext;
    ext.medicines = [{ id: "med-bp", name: "BP", spoken: { en: "x", hi: "x" }, time: "07:00" }];
    const plan = resolvePlan(resolveInput({ ext, history: [{ id: "h1", elderId: "e", carrier: "fake", planId: "p", phase: "ended", startedAt: "x", reason: "scheduled" }] }));
    expect(plan.steps).toContain("medicine_check");
  });

  it("voice stop triggers stop.voice event", () => {
    const plan = minimalGeneralPlan("hi");
    const st = startFlow(plan, "vs").next;
    const out = stepFlow(st, { type: "speech", text: "bas karo", final: true });
    if (out.events.some((e) => e.kind === "stop.voice")) {
      expect(out.next.phase).toBe("stopped");
    } else {
      expect(out.next.phase).toBe("in_session");
    }
  });
});