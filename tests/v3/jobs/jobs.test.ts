import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { applyV3Seed } from "@/v3/core/seed-v3";
import { buildSeedData } from "@/lib/server/seed";
import { readStore, replaceStore } from "@/lib/server/store";
import { runWithStoreContext } from "@/lib/server/store-context";
import { DEMO_IDS } from "@/lib/auth/constants";
import { runDueJobs, runJobByName } from "@/v3/jobs";
import { advanceDemoClock } from "@/v3/core/demo-clock";
import { startCall } from "@/v3/telephony";

describe("v3 jobs scheduler", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is idempotent per job key and day", { timeout: 15_000 }, async () => {
    const clock = "2026-12-11T02:00:00.000Z";
    vi.stubEnv("SAHARA_DEMO_CLOCK", clock);
    await runWithStoreContext({}, async () => {
      replaceStore(applyV3Seed(buildSeedData()));
      const first = await runDueJobs(new Date(clock));
      const planRuns = first.filter((j) => j.key.startsWith("plan.resolve:"));
      expect(planRuns.length).toBe(1);

      const second = await runDueJobs(new Date(clock));
      const planAgain = second.filter((j) => j.key.startsWith("plan.resolve:"));
      expect(planAgain.length).toBe(0);
    });
  });

  it("does not throw when a job throws", { timeout: 15_000 }, async () => {
    const clock = "2026-12-11T02:00:00.000Z";
    vi.stubEnv("SAHARA_DEMO_CLOCK", clock);
    vi.stubEnv("SAHARA_JOBS_THROW_TEST", "1");
    await runWithStoreContext({}, async () => {
      replaceStore(applyV3Seed(buildSeedData()));
      const runs = await runDueJobs(new Date(clock));
      expect(runs.some((r) => r.status === "error")).toBe(true);
    });
  });

  it("fires call.retry once after fifteen minutes on the demo clock", { timeout: 15_000 }, async () => {
    const clock = "2026-12-11T02:00:00.000Z";
    vi.stubEnv("SAHARA_DEMO_CLOCK", clock);
    await runWithStoreContext({}, async () => {
      replaceStore(applyV3Seed(buildSeedData()));
      const data = readStore();
      const startedAt = new Date(clock).toISOString();
      data.calls = data.calls ?? [];
      data.calls.push({
        id: "no-answer-1",
        elderId: DEMO_IDS.elder,
        carrier: "fake",
        planId: "plan-test",
        phase: "no_answer",
        startedAt,
        reason: "scheduled",
      });

      const before = data.calls.length;
      await runJobByName("call.retry", new Date(clock));
      expect(readStore().calls!.length).toBe(before);

      const afterRetry = advanceDemoClock(15 * 60 * 1000);
      await runJobByName("call.retry", afterRetry);
      const after = readStore().calls!.filter((c) => c.reason === "retry").length;
      expect(after).toBe(1);

      const again = advanceDemoClock(60 * 1000);
      await runJobByName("call.retry", again);
      expect(readStore().calls!.filter((c) => c.reason === "retry").length).toBe(1);
    });
  });

  it("places retry via startCall stub", async () => {
    const out = await startCall(DEMO_IDS.elder, "retry");
    expect(out.placed).toBe(true);
  });
});