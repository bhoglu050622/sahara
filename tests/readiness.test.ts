import { describe, expect, it } from "vitest";
import { createEngine, runScript, step, type EngineConfig } from "@/lib/conversation/engine";
import { routineFor } from "@/lib/conversation/exercises";
import { defaultElderLimits } from "@/lib/conversation/limits";

const knee: EngineConfig = {
  salutation: "Papa ji",
  condition: "knee_pain",
  language: "hindi",
  locale: "hi",
  callTime: "07:30",
  quick: true,
  sessionDate: "2026-12-11",
  ledgerConsentGranted: true,
};

const gateClear = ["nahi", "nahi"] as const;

const saharaText = (r: ReturnType<typeof runScript>) =>
  r.turns.filter((t) => t.speaker === "sahara").map((t) => t.text).join(" ");

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

describe("readiness gate", () => {
  it("gate yes → zero exercise prompts in transcript", () => {
    const r = runScript(knee, ["haan ji", "haan"]);
    const text = saharaText(r);
    expect(text).not.toContain("Pehli kasrat:");
    expect(text).not.toContain("exercise.intro");
    expect(r.state.exercisesDone).toBe(0);
    expect(r.state.ended).toBe(true);
    expect(r.state.redFlag?.category).toMatch(/chest|breath|dizzy/);
  });

  it("gate q2 fever yes skips exercise with warm rest line, no tier-1 stop", () => {
    const r = runScript(knee, ["haan ji", ...gateClear.slice(0, 1), "haan ji"]);
    expect(r.state.exercisesDone).toBe(0);
    expect(r.state.redFlag).toBeNull();
    expect(saharaText(r)).toContain("Aaj kasrat nahi");
    expect(r.state.status).toBe("skipped");
  });

  it("answers gate with keypad 1/2", () => {
    let res = step(createEngine(knee), { type: "start" });
    res = step(res.state, { type: "utterance", text: "haan ji", confidence: 0.9 });
    expect(res.state.awaiting).toBe("gate_q1");
    res = step(res.state, { type: "keypad", key: "2" });
    expect(res.state.awaiting).toBe("gate_q2");
    res = step(res.state, { type: "keypad", key: "2" });
    expect(res.state.awaiting).toBe("pain_before");
  });

  it("gate adds ≤15 s in the golden call (words × 0.4 s)", () => {
    const r = runScript(knee, ["haan ji", ...gateClear]);
    const lines: string[] = [];
  let inGate = false;
  let pastGate = false;
    for (const t of r.turns) {
      if (t.speaker !== "sahara") continue;
      if (t.text.includes("seene mein dard") || t.text.includes("सीने")) inGate = true;
      if (inGate && !pastGate) {
        lines.push(t.text);
        if (t.text.includes("ghutne mein dard") || t.text.includes("घुटने")) pastGate = true;
      }
    }
    const gateWords = wordCount(lines.join(" "));
    expect(gateWords * 0.4).toBeLessThanOrEqual(15);
  });

  it("treats not sure once more then as yes on gate q1", () => {
    const r = runScript(knee, ["haan ji", "pata nahi", "haan"]);
    expect(r.state.exercisesDone).toBe(0);
    expect(r.state.redFlag).not.toBeNull();
  });

  it("asks weekly fall question on Mondays", () => {
    const monday: EngineConfig = { ...knee, sessionDate: "2026-12-07" };
    const r = runScript(monday, ["haan ji", "nahi", ...gateClear]);
    expect(saharaText(r)).toContain("Pichhle hafte");
  });
});

describe("elder limits", () => {
  it("seatedOnly → no standing move offered", () => {
    const limits = { ...defaultElderLimits("knee_pain"), seatedOnly: true };
    const ids = routineFor("knee_pain", "standard", limits).map((e) => e.id);
    expect(ids).not.toContain("sit_to_stand");
    expect(ids).not.toContain("chair_balance");
    const r = runScript({ ...knee, limits }, ["haan ji", ...gateClear, "kam", "theek", "theek", "theek", "theek", "kam", "haan"]);
    for (const id of r.state.completedIds) {
      const ex = routineFor("knee_pain", "standard", limits).find((e) => e.id === id);
      expect(ex?.requires?.standing).not.toBe(true);
    }
  });

  it("hip fracture default limits never offer standing balance", () => {
    const limits = defaultElderLimits("hip_fracture");
    const ids = routineFor("hip_fracture", "standard", limits).map((e) => e.id);
    expect(ids).not.toContain("chair_balance");
    expect(ids).not.toContain("sit_to_stand");
  });
});