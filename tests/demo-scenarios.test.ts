import { describe, expect, it } from "vitest";
import { DEMO_SCENARIOS } from "@/lib/conversation/demo-scenarios";
import { createEngine, runScript, step, type EngineConfig } from "@/lib/conversation/engine";

const knee: EngineConfig = {
  salutation: "Papa ji",
  condition: "knee_pain",
  language: "hindi",
  callTime: "07:30",
  quick: true,
  sessionDate: "2026-12-11",
  ledgerConsentGranted: true,
};

function playTurns(script: string[]) {
  return runScript(knee, script);
}

describe("practice demo scenarios", () => {
  it("defines four personas", () => {
    expect(DEMO_SCENARIOS).toHaveLength(4);
    expect(DEMO_SCENARIOS.map((s) => s.id)).toEqual(["happy-path", "red-flag", "high-pain", "keypad-silence"]);
  });

  it("happy-path completes with 4 exercises", () => {
    const s = DEMO_SCENARIOS.find((x) => x.id === "happy-path")!;
    const texts = s.turns.filter((t) => t.event.type === "utterance").map((t) => (t.event as { text: string }).text);
    const r = playTurns(texts);
    expect(r.state.status).toBe("completed");
    expect(r.state.exercisesDone).toBe(4);
  });

  it("red-flag stops on dizzy phrase", () => {
    const s = DEMO_SCENARIOS.find((x) => x.id === "red-flag")!;
    const texts = s.turns.filter((t) => t.event.type === "utterance").map((t) => (t.event as { text: string }).text);
    const r = playTurns(texts);
    expect(r.state.status).toBe("stopped");
    expect(r.state.redFlag?.category).toBe("dizzy");
  });

  it("high-pain uses gentle routine", () => {
    const s = DEMO_SCENARIOS.find((x) => x.id === "high-pain")!;
    const texts = s.turns.filter((t) => t.event.type === "utterance").map((t) => (t.event as { text: string }).text);
    const r = playTurns(texts);
    expect(r.state.routine).toBe("gentle");
    expect(r.state.status).toBe("completed");
  });

  it("keypad scenario uses keypad, hits one silence prompt, and still completes", () => {
    let res = step(createEngine(knee), { type: "start" });
    let silencePrompted = false;
    for (const turn of DEMO_SCENARIOS.find((x) => x.id === "keypad-silence")!.turns) {
      res = step(res.state, turn.event as Parameters<typeof step>[1]);
      if (turn.event.type === "silence") silencePrompted = res.lines.some((l) => /wahan hain/i.test(l.text));
    }
    expect(res.state.keypadUsed).toBe(true);
    expect(silencePrompted).toBe(true);
    expect(res.state.status).toBe("completed");
    expect(res.state.exercisesDone).toBe(4);
    expect(res.state.painAfter).toBe("low");
  });

  it("every persona runs to an ended call with no leftover turns", () => {
    for (const scenario of DEMO_SCENARIOS) {
      let res = step(createEngine(knee), { type: "start" });
      scenario.turns.forEach((turn, i) => {
        expect(res.state.ended, `${scenario.id} ended before turn ${i}`).toBe(false);
        res = step(res.state, turn.event as Parameters<typeof step>[1]);
      });
      expect(res.state.ended, `${scenario.id} did not end`).toBe(true);
    }
  });
});