import { describe, expect, it } from "vitest";
import {
  clampDemoStage,
  demoStageDelta,
  demoStageFromArrowKey,
  nextDemoStage,
  prevDemoStage,
} from "@/components/demo/demo-stage-nav";

describe("demo stage navigation", () => {
  it("clamps steps to 1..5", () => {
    expect(clampDemoStage(0)).toBe(1);
    expect(clampDemoStage(3)).toBe(3);
    expect(clampDemoStage(9)).toBe(5);
  });

  it("steps next and prev within bounds", () => {
    expect(nextDemoStage(5)).toBe(5);
    expect(prevDemoStage(1)).toBe(1);
    expect(nextDemoStage(2)).toBe(3);
    expect(prevDemoStage(4)).toBe(3);
  });

  it("computes transition direction", () => {
    expect(demoStageDelta(2, 4)).toBe(1);
    expect(demoStageDelta(4, 2)).toBe(-1);
    expect(demoStageDelta(3, 3)).toBe(0);
  });

  it("maps arrow keys at edges", () => {
    expect(demoStageFromArrowKey("ArrowRight", 5)).toBeNull();
    expect(demoStageFromArrowKey("ArrowLeft", 1)).toBeNull();
    expect(demoStageFromArrowKey("ArrowRight", 2)).toBe(3);
    expect(demoStageFromArrowKey("ArrowLeft", 3)).toBe(2);
    expect(demoStageFromArrowKey("Enter", 2)).toBeNull();
  });
});