/** MediaPipe pose indices (lite / full body). */
export const POSE_WRIST_LEFT = 15;
export const POSE_WRIST_RIGHT = 16;
export const POSE_SHOULDER_LEFT = 11;
export const POSE_SHOULDER_RIGHT = 12;

export type PoseLandmark = { x: number; y: number; visibility?: number };

export type ArmRaiseRepOptions = {
  /** Normalized y delta above shoulder midpoint (smaller y = higher on screen). */
  yThreshold?: number;
  debounceMs?: number;
  /** When true, both wrists must clear the threshold; otherwise either wrist counts. */
  requireBothWrists?: boolean;
  minVisibility?: number;
};

export type ArmRaiseRepPhase = "down" | "up";

export type ArmRaiseRepCounter = {
  readonly reps: number;
  readonly phase: ArmRaiseRepPhase;
  reset: () => void;
  tick: (landmarks: PoseLandmark[] | undefined, nowMs?: number) => number | null;
};

export function createArmRaiseRepCounter(opts: ArmRaiseRepOptions = {}): ArmRaiseRepCounter {
  const yThreshold = opts.yThreshold ?? 0.08;
  const debounceMs = opts.debounceMs ?? 400;
  const requireBothWrists = opts.requireBothWrists ?? true;
  const minVisibility = opts.minVisibility ?? 0.5;

  let reps = 0;
  let phase: ArmRaiseRepPhase = "down";
  let lastRepAt = 0;

  const wristAbove = (lm: PoseLandmark | undefined, shoulderY: number): boolean | null => {
    if (!lm) return null;
    if ((lm.visibility ?? 1) < minVisibility) return null;
    return lm.y < shoulderY - yThreshold;
  };

  const wristsRaised = (landmarks: PoseLandmark[], shoulderY: number): boolean | null => {
    const left = wristAbove(landmarks[POSE_WRIST_LEFT], shoulderY);
    const right = wristAbove(landmarks[POSE_WRIST_RIGHT], shoulderY);
    if (requireBothWrists) {
      if (left === null || right === null) return null;
      return left && right;
    }
    if (left === true || right === true) return true;
    if (left === false && right === false) return false;
    return null;
  };

  return {
    get reps() {
      return reps;
    },
    get phase() {
      return phase;
    },
    reset() {
      reps = 0;
      phase = "down";
      lastRepAt = 0;
    },
    tick(landmarks, nowMs = Date.now()) {
      if (!landmarks || landmarks.length < POSE_WRIST_RIGHT + 1) return null;
      const shoulderY =
        ((landmarks[POSE_SHOULDER_LEFT]?.y ?? 0) + (landmarks[POSE_SHOULDER_RIGHT]?.y ?? 0)) / 2;
      const raised = wristsRaised(landmarks, shoulderY);
      if (raised === null) return null;

      if (phase === "down" && raised) {
        phase = "up";
        return null;
      }
      if (phase === "up" && !raised) {
        phase = "down";
        if (reps > 0 && nowMs - lastRepAt < debounceMs) return null;
        reps += 1;
        lastRepAt = nowMs;
        return reps;
      }
      return null;
    },
  };
}