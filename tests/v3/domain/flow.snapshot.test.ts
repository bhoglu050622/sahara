import { describe, expect, it } from "vitest";
import { startFlow } from "@/v3/domain/flow";
import { renderPrompt } from "@/v3/domain/prompts";
import { minimalGeneralPlan } from "./fixtures";

/** Strings copied from public/calls/calls.js (L.*). */
const CALLS_JS = {
  hi: {
    greet: "नमस्ते पापा जी! मैं सहारा हूँ। सुबह की कसरत का समय।",
    sit: "कुर्सी पर आराम से बैठिए। रुकना हो तो कभी भी 9 दबाइए।",
    feel: "आज कैसा लग रहा है? 1 ठीक हूँ, 2 थका हुआ, 3 तबियत ठीक नहीं",
    stop: "ठीक है, हम रुक गए। आराम कीजिए।",
    arms: "धीरे से हाथ ऊपर उठाइए",
  },
  pa: {
    greet: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਪਾਪਾ ਜੀ! ਮੈਂ ਸਹਾਰਾ ਹਾਂ। ਸਵੇਰ ਦੀ ਕਸਰਤ ਦਾ ਵੇਲਾ।",
    sit: "ਕੁਰਸੀ 'ਤੇ ਆਰਾਮ ਨਾਲ ਬੈਠੋ। ਰੁਕਣਾ ਹੋਵੇ ਤਾਂ ਕਦੇ ਵੀ 9 ਦਬਾਓ।",
    feel: "ਅੱਜ ਕਿਵੇਂ ਲੱਗ ਰਿਹਾ ਹੈ? 1 ਠੀਕ, 2 ਥੱਕਿਆ, 3 ਤਬੀਅਤ ਠੀਕ ਨਹੀਂ",
    stop: "ਠੀਕ ਹੈ, ਅਸੀਂ ਰੁਕ ਗਏ। ਆਰਾਮ ਕਰੋ।",
  },
};

describe("critical path say text", () => {
  it("hi matches calls.js", () => {
    const plan = minimalGeneralPlan("hi");
    const started = startFlow(plan, "x");
    expect(started.say[0]?.text).toBe(CALLS_JS.hi.greet);
    expect(renderPrompt("v3.sit", "hi")).toBe(CALLS_JS.hi.sit);
    expect(renderPrompt("v3.feel", "hi")).toBe(CALLS_JS.hi.feel);
    expect(renderPrompt("v3.stop", "hi")).toBe(CALLS_JS.hi.stop);
    expect(renderPrompt("v3.exercise.arms", "hi")).toBe(CALLS_JS.hi.arms);
  });

  it("pa matches calls.js", () => {
    expect(renderPrompt("v3.greet", "pa")).toBe(CALLS_JS.pa.greet);
    expect(renderPrompt("v3.sit", "pa")).toBe(CALLS_JS.pa.sit);
    expect(renderPrompt("v3.feel", "pa")).toBe(CALLS_JS.pa.feel);
    expect(renderPrompt("v3.stop", "pa")).toBe(CALLS_JS.pa.stop);
  });
});