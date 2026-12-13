/** Ration Sarvam ₹100 credits — STT min + dynamic TTS chars (PLAN §3.6). */

export type SpendTier = "sarvam" | "azure" | "keypad_only";

export type SpendSnapshot = {
  inrEstimate: number;
  sttSeconds: number;
  ttsChars: number;
  tier: SpendTier;
};

export const SARVAM_STT_INR_PER_MIN = 0.49;
export const SARVAM_TTS_INR_PER_1K_CHARS = 2.0;

export function defaultMaxInr(): number {
  const raw = process.env.SARVAM_MAX_INR;
  const n = raw ? Number(raw) : 90;
  return Number.isFinite(n) && n > 0 ? n : 90;
}

export interface SpendMeter {
  recordSttSeconds(seconds: number): void;
  recordTtsChars(chars: number): void;
  snapshot(maxInr?: number): SpendSnapshot;
  reset(): void;
}

export function spendTier(inr: number, maxInr: number): SpendTier {
  if (inr >= maxInr * 1.12) return "keypad_only";
  if (inr >= maxInr) return "azure";
  return "sarvam";
}

export function inrFromUsage(sttSeconds: number, ttsChars: number): number {
  return (sttSeconds / 60) * SARVAM_STT_INR_PER_MIN + (ttsChars / 1000) * SARVAM_TTS_INR_PER_1K_CHARS;
}

export function createSpendMeter(maxInr = defaultMaxInr()): SpendMeter {
  let sttSeconds = 0;
  let ttsChars = 0;
  return {
    recordSttSeconds(s) {
      if (s > 0) sttSeconds += s;
    },
    recordTtsChars(c) {
      if (c > 0) ttsChars += c;
    },
    snapshot(cap = maxInr) {
      const inrEstimate = inrFromUsage(sttSeconds, ttsChars);
      return {
        inrEstimate,
        sttSeconds,
        ttsChars,
        tier: spendTier(inrEstimate, cap),
      };
    },
    reset() {
      sttSeconds = 0;
      ttsChars = 0;
    },
  };
}

/** Global meter for the gateway process (tests can replace via setSpendMeterForTests). */
let activeMeter: SpendMeter = createSpendMeter();

export function getSpendMeter(): SpendMeter {
  return activeMeter;
}

export function setSpendMeterForTests(meter: SpendMeter): void {
  activeMeter = meter;
}

export function resetSpendMeterForTests(): void {
  activeMeter = createSpendMeter();
}