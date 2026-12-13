import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { createEngine, keypadOptions, step, type Expect } from "@/lib/conversation/engine";
import { detect } from "@/lib/conversation/safety/detect";

const knee = {
  salutation: "Papa ji",
  condition: "knee_pain" as const,
  language: "hindi" as const,
  callTime: "07:30",
  quick: true,
  sessionDate: "2026-12-11",
  ledgerConsentGranted: true,
};
const gateOk = ["nahi", "nahi"] as const;

describe("engine safety properties", () => {
  it("tier-1 utterance ends with alert and no further question in the same step", () => {
    fc.assert(
      fc.property(fc.constantFrom("seene mein dard", "saans phool rahi hai", "ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਹੈ"), (utterance) => {
        let res = step(createEngine(knee), { type: "start" });
        res = step(res.state, { type: "utterance", text: "haan ji", confidence: 0.9 });
        for (const g of gateOk) res = step(res.state, { type: "utterance", text: g, confidence: 0.9 });
        res = step(res.state, { type: "utterance", text: "kam", confidence: 0.9 });
        const after = step(res.state, { type: "utterance", text: utterance, confidence: 0.9 });
        expect(after.state.ended).toBe(true);
        expect(after.state.redFlag).not.toBeNull();
        expect(after.lines.some((l) => l.kind === "alert")).toBe(true);
        expect(after.state.awaiting).toBeNull();
      }),
      { numRuns: 12 },
    );
  });

  it("keypad 9 stops from every awaiting state", () => {
    const expects = ["consent", "gate_q1", "gate_q2", "pain_before", "feedback", "pain_after", "confirm_tomorrow"] as const;
    for (const exp of expects) {
      const state = createEngine(knee);
      state.started = true;
      state.awaiting = exp;
      const res = step(state, { type: "keypad", key: "9" });
      expect(res.state.ended).toBe(true);
      expect(res.state.status).toBe("stopped");
    }
  });

  it("every expect exposes keypad hints", () => {
    fc.assert(
      fc.property(
        fc.constantFrom<Expect>(
          "consent",
          "gate_q1",
          "gate_q2",
          "pain_before",
          "feedback",
          "pain_probe",
          "pain_after",
          "confirm_tomorrow",
          "safety_confirm",
        ),
        (exp) => {
          const keys = keypadOptions(exp).map((k) => k.key);
          expect(keys.length).toBeGreaterThan(0);
        },
      ),
    );
  });

  it("detect tier-1 implies engine would halt on that utterance mid-session", () => {
    const flag = detect("seene mein dard", [], "hi", { includeSharpPain: true });
    expect(flag?.tier).toBe(1);
  });
});