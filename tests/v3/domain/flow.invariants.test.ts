import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CALM_CHECK_DELAY_MS, KEYS, type Digit, type FlowInput } from "@/v3/contracts";
import { startFlow, stepFlow } from "@/v3/domain/flow";
import { renderPrompt } from "@/v3/domain/prompts";
import { minimalGeneralPlan, demoProgram, resolveInput, returningHistory } from "./fixtures";
import { resolvePlan } from "@/v3/domain/plan";

const langs = ["hi", "pa", "en"] as const;

function arbitraryInput(): fc.Arbitrary<FlowInput> {
  return fc.oneof(
    fc.record({ type: fc.constant("dtmf" as const), digit: fc.constantFrom<Digit>("0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "#") }),
    fc.record({ type: fc.constant("timeout" as const) }),
    fc.record({ type: fc.constant("hangup" as const) }),
    fc.record({ type: fc.constant("speech" as const), text: fc.string(), final: fc.boolean() }),
    fc.record({ type: fc.constant("timer" as const), name: fc.constant("calm_check" as const) }),
  );
}

describe("flow invariants", () => {
  it.each(langs)("invariant A: keypad 9 stops with calm timer (%s)", (lang) => {
    const plan = minimalGeneralPlan(lang);
    const st = startFlow(plan, "call-inv-a").next;
    const out = stepFlow(st, { type: "dtmf", digit: KEYS.STOP });
    expect(out.next.phase).toBe("stopped");
    expect(out.say[0]?.text).toBe(renderPrompt("v3.stop", lang));
    expect(out.say.some((s) => s.promptId === "v3.in30")).toBe(true);
    expect(out.events.some((e) => e.kind === "stop.keypad")).toBe(true);
    expect(out.timers).toEqual([{ name: "calm_check", ms: CALM_CHECK_DELAY_MS }]);
    expect(out.say.every((s) => !s.promptId.startsWith("v3.exercise"))).toBe(true);
  });

  it.each([
    ["seene mein dard", "hi"],
    ["saans phool rahi hai", "hi"],
    ["ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਹੈ", "pa"],
  ] as const)("invariant B: red flag halts session (%s)", (text, lang) => {
    const plan = minimalGeneralPlan(lang);
    const st0 = startFlow(plan, "call-inv-b").next;
    const st = stepFlow(st0, { type: "dtmf", digit: KEYS.YES }).next;
    const out = stepFlow(st, { type: "speech", text, final: true });
    expect(out.next.phase).toBe("red_flag");
    expect(out.say[0]?.promptId).toBe("v3.redflag");
    expect(out.events.some((e) => e.kind === "redflag.detected")).toBe(true);
    expect(out.events.some((e) => e.kind === "alert.raised")).toBe(true);
    expect(out.hangup).toBe(true);
  });

  it.each(langs)("property A over random inputs", (lang) => {
    fc.assert(
      fc.property(fc.array(arbitraryInput(), { minLength: 1, maxLength: 12 }), (inputs) => {
        const plan = minimalGeneralPlan(lang);
        let state = startFlow(plan, "call-prop-a").next;
        for (const input of inputs) {
          if (state.phase === "ended") break;
          const out = stepFlow(state, input);
          if (input.type === "dtmf" && input.digit === KEYS.STOP && state.phase === "in_session") {
            expect(out.next.phase).toBe("stopped");
            expect(out.say[0]?.promptId).toBe("v3.stop");
            expect(out.timers.some((t) => t.name === "calm_check")).toBe(true);
          }
          state = out.next;
        }
      }),
      { numRuns: 40 },
    );
  });

  it.each(langs)("property B over red-flag phrases", (lang) => {
    const phrases = ["seene mein dard", "saans nahi aa rahi", "bahut tez dard"];
    fc.assert(
      fc.property(fc.constantFrom(...phrases), (text) => {
        const plan = minimalGeneralPlan(lang);
        const state = startFlow(plan, "call-prop-b").next;
        const out = stepFlow(state, { type: "speech", text, final: true });
        expect(out.next.phase).toBe("red_flag");
        expect(out.hangup).toBe(true);
      }),
      { numRuns: 20 },
    );
  });

  it("pain 5 ends with pain_cancel", () => {
    const p = demoProgram();
    const plan = resolvePlan(resolveInput({ program: p, ext: { ...resolveInput().ext, programId: p.id }, history: returningHistory() }));
    let state = startFlow(plan, "pain5").next;
    state = stepFlow(state, { type: "dtmf", digit: KEYS.YES }).next;
    const pain = stepFlow(state, { type: "dtmf", digit: "5" });
    expect(pain.next.phase).toBe("ended");
    expect(pain.next.stopReason).toBe("pain_cancel");
    expect(pain.events.some((e) => e.kind === "pain.scored")).toBe(true);
  });

  it("calm check fine ends thanks", () => {
    const plan = minimalGeneralPlan("hi");
    let state = startFlow(plan, "calm").next;
    state = stepFlow(state, { type: "dtmf", digit: KEYS.STOP }).next;
    state = stepFlow(state, { type: "timer", name: "calm_check" }).next;
    const fine = stepFlow(state, { type: "dtmf", digit: KEYS.YES });
    expect(fine.events.some((e) => e.kind === "calm.result")).toBe(true);
    expect(fine.say[0]?.promptId).toBe("v3.calm.thanks");
  });
});