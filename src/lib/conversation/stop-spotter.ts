import { detectStopUtterance } from "./safety/detect";

/** Max time allowed from stop phrase on a partial transcript to cutting TTS playback. */
export const BARGE_IN_CUT_DEADLINE_MS = 300;

/** Interim / partial transcript STOP layer (keypad 9 stays model-free in the engine). */
export function shouldStopOnPartial(raw: string): boolean {
  return detectStopUtterance(raw);
}