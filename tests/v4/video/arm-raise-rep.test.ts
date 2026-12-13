import { describe, expect, it, vi } from "vitest";
import {
  POSE_SHOULDER_LEFT,
  POSE_SHOULDER_RIGHT,
  POSE_WRIST_LEFT,
  POSE_WRIST_RIGHT,
  createArmRaiseRepCounter,
  type PoseLandmark,
} from "@/v4/video/arm-raise-rep";

function blankLandmarks(): PoseLandmark[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
}

function setShoulders(lm: PoseLandmark[], y: number) {
  lm[POSE_SHOULDER_LEFT] = { x: 0.4, y, visibility: 1 };
  lm[POSE_SHOULDER_RIGHT] = { x: 0.6, y, visibility: 1 };
}

function setWrists(lm: PoseLandmark[], y: number, vis = 1) {
  lm[POSE_WRIST_LEFT] = { x: 0.35, y, visibility: vis };
  lm[POSE_WRIST_RIGHT] = { x: 0.65, y, visibility: vis };
}

describe("arm raise rep counter", () => {
  it("counts a rep when both wrists rise above shoulders then return", () => {
    vi.useFakeTimers();
    const counter = createArmRaiseRepCounter({ yThreshold: 0.05, debounceMs: 400 });
    const lm = blankLandmarks();
    setShoulders(lm, 0.4);
    setWrists(lm, 0.5);
    expect(counter.tick(lm, 0)).toBeNull();
    setWrists(lm, 0.3);
    expect(counter.tick(lm, 100)).toBeNull();
    expect(counter.phase).toBe("up");
    setWrists(lm, 0.5);
    expect(counter.tick(lm, 200)).toBe(1);
    vi.useRealTimers();
  });

  it("ignores low-visibility wrists", () => {
    const counter = createArmRaiseRepCounter({ minVisibility: 0.8 });
    const lm = blankLandmarks();
    setShoulders(lm, 0.4);
    setWrists(lm, 0.2, 0.2);
    expect(counter.tick(lm)).toBeNull();
    expect(counter.phase).toBe("down");
  });

  it("allows either wrist when requireBothWrists is false", () => {
    vi.useFakeTimers();
    const counter = createArmRaiseRepCounter({ requireBothWrists: false, debounceMs: 0 });
    const lm = blankLandmarks();
    setShoulders(lm, 0.4);
    lm[POSE_WRIST_LEFT] = { x: 0.35, y: 0.5, visibility: 1 };
    lm[POSE_WRIST_RIGHT] = { x: 0.65, y: 0.5, visibility: 1 };
    lm[POSE_WRIST_LEFT].y = 0.28;
    counter.tick(lm, 0);
    lm[POSE_WRIST_LEFT].y = 0.5;
    expect(counter.tick(lm, 500)).toBe(1);
    vi.useRealTimers();
  });
});