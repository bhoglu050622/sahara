/** Amplitude → speaking flag with hysteresis so the avatar does not flicker between words. */
export const SPEAK_ON_LEVEL = 0.035;
export const SPEAK_OFF_LEVEL = 0.012;
export const SPEAK_HOLD_MS = 320;

export type SpeakingState = { speaking: boolean; quietSince: number | null };

export function nextSpeakingState(prev: SpeakingState, level: number, nowMs: number): SpeakingState {
  if (level >= SPEAK_ON_LEVEL) return { speaking: true, quietSince: null };
  if (!prev.speaking) return prev;
  if (level > SPEAK_OFF_LEVEL) return { speaking: true, quietSince: null };
  const quietSince = prev.quietSince ?? nowMs;
  if (nowMs - quietSince >= SPEAK_HOLD_MS) return { speaking: false, quietSince: null };
  return { speaking: true, quietSince };
}
