import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyV3Seed } from "@/v3/core/seed-v3";
import { buildSeedData } from "@/lib/server/seed";
import { replaceStore } from "@/lib/server/store";
import { runWithStoreContext } from "@/lib/server/store-context";
import { DEMO_IDS } from "@/lib/auth/constants";
import { buildP3Features, clearP3FeaturesCacheForTests } from "@/v3/core/p3-features";
import { emit, recent } from "@/v3/core/events";
import { mapCallEventToP3, SSE_REPLAY_CAP } from "@/v3/core/p3-sse";
import { buildDashboardState } from "@/v3/core/dashboard-state";
import { P3_PAIN_SERIES_14 } from "@/v3/core/p3-seed-series";
import { buildTraceFromEvents, traceAppendStep } from "@/v3/core/call-trace";
import { ask } from "@/v3/insights/ask";
import { withAiTiming } from "@/v3/insights/ai-meta";

const tmp = path.join(os.tmpdir(), `p3-u1-${process.pid}`);

describe("P3 contract", () => {
  beforeEach(() => {
    process.env.DATA_DIR = tmp;
    fs.mkdirSync(tmp, { recursive: true });
    clearP3FeaturesCacheForTests();
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it("features registry lists nine honest rows", () => {
    const f = buildP3Features();
    expect(f.ok).toBe(true);
    expect(f.features).toHaveLength(9);
    expect(f.features.find((x) => x.id === "wispr-dictation")?.honestNote).toMatch(/Browser voice/i);
  });

  it("SSE events carry numeric sseId and map to P3 names", () => {
    runWithStoreContext({}, () => {
      replaceStore(applyV3Seed(buildSeedData()));
      const callId = "call-p3-sse";
      const e = emit(callId, "fake", { kind: "input.dtmf", data: { digit: "9", ms: 200 } });
      expect(e.sseId).toBeGreaterThan(0);
      const mapped = mapCallEventToP3(e);
      expect(mapped?.name).toBe("call.stop9");
      expect(recent(DEMO_IDS.elder, SSE_REPLAY_CAP).length).toBeGreaterThan(0);
    });
  });

  it("state exposes series14 pain story and 6/7 week", () => {
    // Pin the clock to the seed anchor so the rolling week does not drift with the real date.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-11T04:00:00.000Z"));
    try {
    runWithStoreContext({}, () => {
      replaceStore(applyV3Seed(buildSeedData(new Date("2026-12-11T04:00:00.000Z"))));
      const state = buildDashboardState(DEMO_IDS.elder);
      expect(state!.week.morningsDone).toBe(6);
      expect(state!.week.totalMinutes).toBe(54);
      const scores = state!.series14.map((d) => d.painScore);
      expect(scores).toEqual([...P3_PAIN_SERIES_14]);
    });
    } finally {
      vi.useRealTimers();
    }
  });

  it("trace builds steps from persisted log", () => {
    runWithStoreContext({}, () => {
      const callId = "trace-call-1";
      const base = applyV3Seed(buildSeedData());
      base.calls = [
        ...(base.calls ?? []),
        {
          id: callId,
          elderId: DEMO_IDS.elder,
          carrier: "fake",
          planId: "plan-x",
          phase: "ended",
          startedAt: new Date().toISOString(),
          reason: "manual",
        },
      ];
      replaceStore(base);
      traceAppendStep(callId, { kind: "prompt", promptId: "greeting", text: "Namaste" });
      const trace = buildTraceFromEvents(callId);
      expect(trace?.steps.length).toBeGreaterThan(0);
    });
  });

  it("ask adds ai metadata wrapper and extra intents", async () => {
    await runWithStoreContext({}, async () => {
      replaceStore(applyV3Seed(buildSeedData(new Date("2026-12-11T04:00:00.000Z"))));
      const pacing = await ask(DEMO_IDS.elder, "Will pacing change?", "en");
      expect(pacing.answer).toMatch(/slow|3\+|9/i);
      const wrapped = withAiTiming(Date.now() - 5, pacing, { mode: "rules" });
      expect(wrapped.ai.latencyMs).toBeGreaterThanOrEqual(5);
    });
  });
});