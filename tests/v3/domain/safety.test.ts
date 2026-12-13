import { describe, expect, it } from "vitest";
import { classifySpeech } from "@/v3/domain/safety";

describe("classifySpeech", () => {
  it.each([
    ["ruko", "hi"],
    ["रुको", "hi"],
    ["ਰੁਕੋ", "pa"],
  ] as const)("plain stop %s (%s) is stop without red flag", (text, lang) => {
    const r = classifySpeech(text, lang);
    expect(r.stop).toBe(true);
    expect(r.redFlag).toBeUndefined();
  });

  it.each([
    ["seene mein dard", "hi"],
    ["saans phool rahi hai", "hi"],
    ["main gir gaya", "hi"],
    ["tez dard hai", "hi"],
    ["ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਹੈ", "pa"],
  ] as const)("flags red utterance %s", (text, lang) => {
    const r = classifySpeech(text, lang);
    expect(r.stop).toBe(true);
    expect(r.redFlag).toBeDefined();
  });

  it("does not flag negated pain", () => {
    const r = classifySpeech("dard nahi hai", "hi");
    expect(r.redFlag).toBeUndefined();
  });

  it("fine utterance is not stop", () => {
    expect(classifySpeech("sab theek hai", "hi").stop).toBe(false);
  });
});