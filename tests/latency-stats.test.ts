import { describe, expect, it } from "vitest";
import { latencySummary, percentile } from "@/lib/voice/latency-stats";

describe("latency percentiles", () => {
  it("computes p50 and p90 over the last N samples", () => {
    const all = Array.from({ length: 60 }, (_, i) => (i + 1) * 10);
    const last50 = all.slice(-50);
    const sorted = [...last50].sort((a, b) => a - b);
    const summary = latencySummary(all, 50);
    expect(summary.count).toBe(50);
    expect(summary.p50).toBe(percentile(sorted, 50));
    expect(summary.p90).toBe(percentile(sorted, 90));
  });

  it("handles fewer than window samples", () => {
    const summary = latencySummary([100, 200, 300], 50);
    expect(summary.count).toBe(3);
    expect(summary.p50).toBe(200);
  });

  it("returns zeros when empty", () => {
    const summary = latencySummary([], 50);
    expect(summary.count).toBe(0);
    expect(summary.p50).toBe(0);
    expect(summary.p90).toBe(0);
  });
});