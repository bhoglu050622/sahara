import { describe, expect, it } from "vitest";
import { applyV3Seed } from "@/v3/core/seed-v3";
import { buildSeedData } from "@/lib/server/seed";
import { replaceStore, readStore } from "@/lib/server/store";
import { runWithStoreContext } from "@/lib/server/store-context";
import { V3_IDS } from "@/v3/core/seed-v3";
import { ensureProgramsSeed } from "@/v3/programs/seed-programs";
import { buildPhysioReport, PHYSIO_REPORT_SEED } from "@/v3/programs/physio-report";

describe("physio weekly report", () => {
  it("matches seeded week-3 metrics", { timeout: 15_000 }, () => {
    runWithStoreContext({}, () => {
      const now = new Date("2026-12-11T12:00:00.000Z");
      replaceStore(applyV3Seed(buildSeedData(now)));
      const data = readStore();
      ensureProgramsSeed(data, now);
      const program = data.programs!.find((p) => p.id === V3_IDS.program)!;
      const report = buildPhysioReport(data, program, PHYSIO_REPORT_SEED.week);

      expect(report.sessions).toBe(PHYSIO_REPORT_SEED.sessions);
      expect(report.repsDone).toBe(PHYSIO_REPORT_SEED.repsDone);
      expect(report.holdsDone).toBe(PHYSIO_REPORT_SEED.holdsDone);
      expect(report.painTrend[PHYSIO_REPORT_SEED.painScoreOnDayIndex]).toBe(4);
      expect(report.skipped.some((s) => s.exerciseId === PHYSIO_REPORT_SEED.skippedExerciseId)).toBe(true);
    });
  });
});