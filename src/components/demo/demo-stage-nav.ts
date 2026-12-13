export const DEMO_STAGE_MIN = 1;
export const DEMO_STAGE_MAX = 5;

export function clampDemoStage(step: number): number {
  return Math.min(DEMO_STAGE_MAX, Math.max(DEMO_STAGE_MIN, Math.round(step)));
}

export function nextDemoStage(current: number): number {
  return clampDemoStage(current + 1);
}

export function prevDemoStage(current: number): number {
  return clampDemoStage(current - 1);
}

/** Navigation direction for transitions: +1 forward, -1 back, 0 same step. */
export function demoStageDelta(current: number, target: number): -1 | 0 | 1 {
  const c = clampDemoStage(current);
  const t = clampDemoStage(target);
  if (t > c) return 1;
  if (t < c) return -1;
  return 0;
}

export function demoStageFromArrowKey(key: string, current: number): number | null {
  const c = clampDemoStage(current);
  if (key === "ArrowRight") {
    const n = c + 1;
    return n > DEMO_STAGE_MAX ? null : n;
  }
  if (key === "ArrowLeft") {
    const n = c - 1;
    return n < DEMO_STAGE_MIN ? null : n;
  }
  return null;
}

export const DEMO_STAGE_IDS = [1, 2, 3, 4, 5] as const;
export type DemoStageId = (typeof DEMO_STAGE_IDS)[number];

export function isDemoStageId(n: number): n is DemoStageId {
  return DEMO_STAGE_IDS.includes(n as DemoStageId);
}