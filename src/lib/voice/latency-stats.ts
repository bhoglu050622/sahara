/** Nearest-rank percentile on a sorted numeric array (0–100). */
export function percentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  const clamped = Math.min(100, Math.max(0, p));
  const rank = Math.ceil((clamped / 100) * sortedAsc.length) - 1;
  return sortedAsc[Math.max(0, Math.min(sortedAsc.length - 1, rank))]!;
}

export type LatencySummary = {
  count: number;
  p50: number;
  p90: number;
};

/** Summarize the last `window` voice-to-voice samples (milliseconds). */
export function latencySummary(samplesMs: number[], window = 50): LatencySummary {
  const slice = samplesMs.filter((n) => Number.isFinite(n) && n >= 0).slice(-window);
  if (slice.length === 0) return { count: 0, p50: 0, p90: 0 };
  const sorted = [...slice].sort((a, b) => a - b);
  return {
    count: sorted.length,
    p50: percentile(sorted, 50),
    p90: percentile(sorted, 90),
  };
}