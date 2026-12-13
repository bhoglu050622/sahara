import { describe, expect, it } from "vitest";
import { promptIdsUsed, renderPrompt } from "@/v3/domain/prompts";

describe("prompts", () => {
  it("exposes stable v3 ids for clip manifest", () => {
    const ids = promptIdsUsed();
    expect(ids.length).toBeGreaterThan(20);
    expect(ids.every((id) => id.startsWith("v3."))).toBe(true);
  });

  it("renders plan week placeholder", () => {
    expect(renderPrompt("v3.plan.intro", "en", { week: 3 })).toContain("week 3");
  });

  it("matches calls.js greet hi", () => {
    expect(renderPrompt("v3.greet", "hi")).toBe(
      "नमस्ते पापा जी! मैं सहारा हूँ। सुबह की कसरत का समय।",
    );
  });

  it("matches calls.js greet pa", () => {
    expect(renderPrompt("v3.greet", "pa")).toBe(
      "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਪਾਪਾ ਜੀ! ਮੈਂ ਸਹਾਰਾ ਹਾਂ। ਸਵੇਰ ਦੀ ਕਸਰਤ ਦਾ ਵੇਲਾ।",
    );
  });
});