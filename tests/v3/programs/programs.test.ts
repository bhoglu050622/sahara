import { describe, expect, it } from "vitest";
import { ProgramCreateSchema } from "@/v3/programs/validation";
import { V3_IDS } from "@/v3/core/seed-v3";
import { DEMO_IDS } from "@/lib/auth/constants";
import { applyV3Seed } from "@/v3/core/seed-v3";
import { buildSeedData } from "@/lib/server/seed";
import { replaceStore } from "@/lib/server/store";
import { runWithStoreContext } from "@/lib/server/store-context";
import { createProgram } from "@/v3/programs/service";

describe("program validation", () => {
  it("rejects unknown exercise ids", () => {
    const parsed = ProgramCreateSchema.safeParse({
      elderId: DEMO_IDS.elder,
      clinicianId: V3_IDS.clinician,
      kind: "post_surgery_knee",
      title: { en: "Test", hi: "Test" },
      week: 1,
      totalWeeks: 6,
      exercises: [{ exerciseId: "not_in_library", reps: 8, sets: 2 }],
      startDate: "2026-12-01",
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects reps above clinician caps", () => {
    const parsed = ProgramCreateSchema.safeParse({
      elderId: DEMO_IDS.elder,
      clinicianId: V3_IDS.clinician,
      kind: "post_surgery_knee",
      title: { en: "Test", hi: "Test" },
      week: 1,
      totalWeeks: 6,
      exercises: [{ exerciseId: "quad_set", reps: 31, sets: 2 }],
      startDate: "2026-12-01",
    });
    expect(parsed.success).toBe(false);
  });

  it("creates a program in the store", { timeout: 15_000 }, () => {
    runWithStoreContext({}, () => {
      replaceStore(applyV3Seed(buildSeedData()));
      const result = createProgram({
        elderId: DEMO_IDS.elder,
        clinicianId: V3_IDS.clinician,
        kind: "post_surgery_knee",
        title: { en: "New plan", hi: "Nayi yojana" },
        week: 1,
        totalWeeks: 6,
        exercises: [{ exerciseId: "quad_set", reps: 10, sets: 2, holdSec: 5 }],
        startDate: "2026-12-01",
      });
      expect(result.ok).toBe(true);
    });
  });
});