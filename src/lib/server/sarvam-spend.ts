/** Best-effort Sarvam TTS char tally for the Next.js /api/tts route (mirrors gateway spend guard). */

const SARVAM_TTS_INR_PER_1K_CHARS = 2.0;

let ttsChars = 0;

export function recordWebTtsChars(chars: number): void {
  if (!Number.isFinite(chars) || chars <= 0) return;
  ttsChars += chars;
}

export function webTtsSpendSnapshot(): { ttsChars: number; inrEstimate: number } {
  const inrEstimate = (ttsChars / 1000) * SARVAM_TTS_INR_PER_1K_CHARS;
  return { ttsChars, inrEstimate };
}

export function resetWebTtsSpendForTests(): void {
  ttsChars = 0;
}