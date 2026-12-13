import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyV3Seed, expectedDashboardMetrics } from "@/v3/core/seed-v3";
import { buildSeedData } from "@/lib/server/seed";
import { buildDashboardState } from "@/v3/core/dashboard-state";
import { DEMO_IDS } from "@/lib/auth/constants";
import { readStore, replaceStore } from "@/lib/server/store";
import { runWithStoreContext } from "@/lib/server/store-context";
import { dateKey } from "@/lib/dates";
import { rollingWeekMetrics } from "@/v3/core/demo-timeline";
import { ask } from "@/v3/insights/ask";
import { buildPhysioReport } from "@/v3/programs/physio-report";
import { PHYSIO_REPORT_SEED } from "@/v3/programs/physio-report";

const anchor = new Date("2026-12-11T04:00:00.000Z");
const tmp = path.join(os.tmpdir(), `p2-g3-seed-${process.pid}`);

describe("v3 seed metrics", () => {
  beforeEach(() => {
    process.env.DATA_DIR = tmp;
    fs.mkdirSync(tmp, { recursive: true });
    // Pin the clock to the seed anchor so rolling-week answers do not drift with the real date.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(anchor);
  });

  afterEach(() => {
    vi.useRealTimers();
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  function seedAt(now = anchor) {
    const data = applyV3Seed(buildSeedData(now), now);
    replaceStore(data);
    return data;
  }

  it("matches dashboard headline numbers from legacy sessions", () => {
    runWithStoreContext({}, () => {
      seedAt();
      const today = dateKey(anchor);
      const state = buildDashboardState(DEMO_IDS.elder);
      expect(state).toBeTruthy();
      const week = rollingWeekMetrics(readStore().sessions, today);
      const metrics = expectedDashboardMetrics(anchor);
      expect(week.sessionsDone).toBe(6);
      expect(week.minutesTotal).toBe(54);
      expect(metrics.bestMinutes).toBe(10);
      expect(state!.program?.week).toBe(metrics.programWeek);
      expect(state!.elder.callname).toBe("Papa ji");
      expect(state!.family.name).toBe("Rohit");
      expect(metrics.kneeMentionWeekdays).toEqual(["Tue", "Sat", "Mon"]);
    });
  });

  it("Ask Sahara golden answers match site ANS copy", async () => {
    await runWithStoreContext({}, async () => {
      seedAt();
      const week = await ask(DEMO_IDS.elder, "How was his week?", "en");
      expect(week.answer).toContain("6 of 7");
      expect(week.answer).toContain("54 minutes");
      expect(week.answer).toContain("Thursday");

      const knee = await ask(DEMO_IDS.elder, "Is his knee getting better?", "en");
      expect(knee.answer).toMatch(/Tue, Sat and Mon/);
      expect(knee.answer).toMatch(/last 4 mornings/i);

      const mood = await ask(DEMO_IDS.elder, "Did he sound happy?", "en");
      expect(mood.answer).toMatch(/grandson/i);

      const plan = await ask(DEMO_IDS.elder, "What is tomorrow's plan?", "en");
      expect(plan.answer).toMatch(/7:30|arm raises|Knee lifts stay paused/i);
    });
  });

  it("physio week-3 report matches seed constants", () => {
    runWithStoreContext({}, () => {
      const data = seedAt();
      const program = data.programs!.find((p) => p.id.includes("prog-papaji"))!;
      const report = buildPhysioReport(data, program, 3);
      expect(report.sessions).toBe(PHYSIO_REPORT_SEED.sessions);
      expect(report.painTrend[PHYSIO_REPORT_SEED.painScoreOnDayIndex]).toBe(4);
      expect(report.skipped.some((s) => s.exerciseId === PHYSIO_REPORT_SEED.skippedExerciseId)).toBe(true);
    });
  });
});