/** In-memory telemetry for Under the Hood drawer (pure, unit-tested). */

const RING_MAX = 8;

/**
 * @typedef {{ type: string; ts: string; id?: string; summary: string }} TelemetrySseRow
 */

export function createTelemetryStore() {
  /** @type {TelemetrySseRow[]} */
  const events = [];
  /** @type {number[]} */
  const bargeInSamples = [];
  /** @type {number[]} */
  const voiceTurnSamples = [];
  let lastStop9Ms = null;
  let stackMode = "Offline Fallback";
  let cloudVideoBytes = 0;

  return {
    /** @param {TelemetrySseRow} row */
    pushSseEvent(row) {
      events.unshift(row);
      if (events.length > RING_MAX) events.length = RING_MAX;
    },
    /** @returns {TelemetrySseRow[]} */
    recentSseEvents() {
      return [...events];
    },
    recordBargeIn(ms) {
      if (Number.isFinite(ms)) bargeInSamples.unshift(ms);
      if (bargeInSamples.length > 20) bargeInSamples.length = 20;
    },
    recordVoiceTurn(ms) {
      if (Number.isFinite(ms)) voiceTurnSamples.unshift(ms);
      if (voiceTurnSamples.length > 20) voiceTurnSamples.length = 20;
    },
    recordStop9(ms) {
      if (Number.isFinite(ms)) lastStop9Ms = ms;
    },
    setStackMode(label) {
      stackMode = label;
    },
    setCloudVideoBytes(n) {
      cloudVideoBytes = Number.isFinite(n) ? n : 0;
    },
    avg(samples) {
      if (!samples.length) return null;
      const sum = samples.reduce((a, b) => a + b, 0);
      return Math.round((sum / samples.length) * 10) / 10;
    },
    /** @param {number | null} [poseFps] */
    snapshot(poseFps = null) {
      return {
        stop9Ms: lastStop9Ms,
        bargeInMs: this.avg(bargeInSamples),
        voiceTurnMs: this.avg(voiceTurnSamples),
        poseFps,
        cloudVideoBytes,
        stackMode,
        sseEvents: this.recentSseEvents(),
      };
    },
  };
}

export const TELEMETRY_RING_MAX = RING_MAX;

export const POSE_FPS_STORAGE_KEY = "sahara-v4-pose-fps";
export const TELEMETRY_CHANNEL = "sahara-v4-telemetry";