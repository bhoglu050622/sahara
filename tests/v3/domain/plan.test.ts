import { describe, expect, it } from "vitest";
import { DEFAULT_PAIN_RULES } from "@/v3/contracts";
import { applyPain, resolvePlan } from "@/v3/domain/plan";
import { demoProgram, resolveInput, DEMO_DATE, DEMO_DATE_SUN } from "./fixtures";

describe("resolvePlan", () => {
  it("uses program exercises when active programId set", () => {
    const p = demoProgram();
    const plan = resolvePlan(
      resolveInput({
        program: p,
        ext: { ...resolveInput().ext, programId: p.id },
      }),
    );
    expect(plan.source).toBe("program");
    expect(plan.steps).toContain("pain_score");
    expect(plan.exercises.map((e) => e.exerciseId)).toEqual(["quad_set", "heel_slide", "step_up"]);
  });

  it("adds bad_air_indoor when AQI 250", () => {
    const plan = resolvePlan(
      resolveInput({ context: { elderId: "e", date: DEMO_DATE, badAir: true, heat: false, source: "fixture", fetchedAt: "x", aqi: 250 } }),
    );
    expect(plan.adjustments.some((a) => a.code === "bad_air_indoor")).toBe(true);
    expect(plan.exercises.every((ex) => ex.exerciseId !== "step_up")).toBe(true);
  });

  it("does not force indoor at AQI 150", () => {
    const plan = resolvePlan(
      resolveInput({ context: { elderId: "e", date: DEMO_DATE, badAir: false, heat: false, source: "fixture", fetchedAt: "x", aqi: 150 } }),
    );
    expect(plan.adjustments.some((a) => a.code === "bad_air_indoor")).toBe(false);
  });

  it("adds heat_gentle at 41C", () => {
    const plan = resolvePlan(resolveInput({ context: { elderId: "e", date: DEMO_DATE, badAir: false, heat: true, source: "fixture", fetchedAt: "x", tempMaxC: 41 } }));
    expect(plan.adjustments.some((a) => a.code === "heat_gentle")).toBe(true);
  });

  it("skips heat at 38C", () => {
    const plan = resolvePlan(resolveInput({ context: { elderId: "e", date: DEMO_DATE, badAir: false, heat: false, source: "fixture", fetchedAt: "x", tempMaxC: 38 } }));
    expect(plan.adjustments.some((a) => a.code === "heat_gentle")).toBe(false);
  });

  it("fasting when observes set", () => {
    const plan = resolvePlan(resolveInput({ ext: { ...resolveInput().ext, observes: ["ekadashi"] } }));
    expect(plan.adjustments.some((a) => a.code === "fasting_gentle")).toBe(true);
  });

  it("memory check on Sunday", () => {
    const plan = resolvePlan(resolveInput({ date: DEMO_DATE_SUN }));
    expect(plan.memoryCheck).toBe(true);
    expect(plan.steps).toContain("memory_check");
  });

  it("screening heart uses gentle adjustment", () => {
    const plan = resolvePlan(resolveInput({ ext: { ...resolveInput().ext, screening: { heart: true, fall: false, joint: false } } }));
    expect(plan.adjustments.some((a) => a.code === "screening_gentle")).toBe(true);
  });

  it("throws on unknown exercise in program", () => {
    const p = demoProgram();
    p.exercises = [{ exerciseId: "no_such_move", reps: 1, sets: 1 }];
    expect(() =>
      resolvePlan(resolveInput({ program: p, ext: { ...resolveInput().ext, programId: p.id } })),
    ).toThrow(/Unknown exercise/);
  });

  it("adaptive_up after 3 fine calls", () => {
    const history = [1, 2, 3].map((i) => ({
      id: `c${i}`,
      elderId: "e",
      carrier: "fake" as const,
      planId: "p",
      phase: "ended" as const,
      startedAt: "x",
      reason: "scheduled" as const,
    }));
    const plan = resolvePlan(resolveInput({ history }));
    expect(plan.adjustments.some((a) => a.code === "adaptive_up")).toBe(true);
  });

  it("adaptive_pause when recent high pain", () => {
    const pain = [
      { id: "p1", elderId: "e", score: 4 as const, callId: "c", at: `${DEMO_DATE}T08:00:00.000Z` },
      { id: "p2", elderId: "e", score: 5 as const, callId: "c2", at: `${DEMO_DATE}T08:00:00.000Z` },
    ];
    const plan = resolvePlan(resolveInput({ pain }));
    expect(plan.adjustments.some((a) => a.code === "adaptive_pause")).toBe(true);
  });
});

describe("applyPain", () => {
  const base = resolvePlan(resolveInput({ program: demoProgram(), ext: { ...resolveInput().ext, programId: demoProgram().id } }));

  it.each([1, 2, 3] as const)("pain %i keeps all exercises", (score) => {
    const { plan, changed } = applyPain(base, score, DEFAULT_PAIN_RULES, resolveInput().library);
    expect(changed).toBe(false);
    expect(plan.exercises.length).toBe(3);
  });

  it("pain 4 slows and drops step_up", () => {
    const { plan, changed } = applyPain(base, 4, DEFAULT_PAIN_RULES, resolveInput().library);
    expect(changed).toBe(true);
    expect(plan.exercises.some((e) => e.exerciseId === "step_up")).toBe(false);
    expect(plan.exercises[0]?.paceFactor).toBe(0.7);
  });

  it("pain 5 clears exercises", () => {
    const { plan, changed } = applyPain(base, 5, DEFAULT_PAIN_RULES, resolveInput().library);
    expect(changed).toBe(true);
    expect(plan.exercises).toEqual([]);
  });
});