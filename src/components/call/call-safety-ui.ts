import type { EngineState } from "@/lib/conversation/engine";

/** Full-screen STOP overlay — same tick as engine halt (no waiting on TTS). */
export function shouldOpenSafetyOverlay(
  before: EngineState | null,
  after: EngineState,
  event?: { type: string; key?: string },
): boolean {
  if (event?.type === "keypad" && event.key === "9") return true;
  return Boolean(after.redFlag && !before?.redFlag);
}