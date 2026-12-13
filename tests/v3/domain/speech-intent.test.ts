import { describe, expect, it } from "vitest";
import { speechToDigit } from "@/v3/domain/speech-intent";
import { startFlow, stepFlow } from "@/v3/domain/flow";

describe("speechToDigit", () => {
  it.each([
    ["ठीक है।", "yes_no", "1"],
    ["haan ji", "yes_no", "1"],
    ["ਹਾਂ ਜੀ", "yes_no", "1"],
    ["नहीं", "yes_no", "2"],
    ["ji nahi", "yes_no", "2"],
    ["हेलो।", "any", "1"],
    ["दो", "feel_1_3", "2"],
    ["thak gaya hoon", "feel_1_3", "2"],
    ["तबीयत खराब है", "feel_1_3", "3"],
    ["teen", "pain_1_5", "3"],
    ["ਪੰਜ", "pain_1_5", "5"],
  ] as const)("%s (%s) -> %s", (text, exp, digit) => {
    expect(speechToDigit(text, exp)).toBe(digit);
  });
  it("returns null when the words don't answer the question", () => {
    expect(speechToDigit("हेलो।", "yes_no")).toBeNull();
    expect(speechToDigit("aaj mausam", "pain_1_5")).toBeNull();
    expect(speechToDigit("", "yes_no")).toBeNull();
  });
});

describe("stepFlow speech answers", () => {
  it("spoken yes advances like keypad 1; unknown speech re-prompts", async () => {
    const { startFlow, stepFlow } = await import("@/v3/domain/flow");
    const { minimalGeneralPlan } = await import("./fixtures");
    const plan = minimalGeneralPlan("hi");
    const st = startFlow(plan, "speech-yes").next;
    const viaKey = stepFlow(st, { type: "dtmf", digit: "1" });
    const viaVoice = stepFlow(st, { type: "speech", text: "हाँ जी", final: true });
    expect(viaVoice.say.map((s) => s.promptId)).toEqual(viaKey.say.map((s) => s.promptId));
    expect(viaVoice.say.length).toBeGreaterThan(0);
    const unknown = stepFlow(st, { type: "speech", text: "kya", final: true });
    expect(unknown.say[0]?.promptId).toBe("v3.repeat");
  });
});
