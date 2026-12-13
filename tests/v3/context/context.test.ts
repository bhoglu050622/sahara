import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { applyV3Seed } from "@/v3/core/seed-v3";
import { buildSeedData } from "@/lib/server/seed";
import { replaceStore } from "@/lib/server/store";
import { runWithStoreContext } from "@/lib/server/store-context";
import { DEMO_IDS } from "@/lib/auth/constants";
import { getContext } from "@/v3/context";

describe("context snapshots", () => {
  beforeEach(() => {
    process.env.SAHARA_CONTEXT_PROVIDER = "fixture";
  });

  afterEach(() => {
    delete process.env.SAHARA_CONTEXT_PROVIDER;
  });

  it("switches fixtures in demo mode", async () => {
    await runWithStoreContext({}, async () => {
      replaceStore(applyV3Seed(buildSeedData()));
      const normal = await getContext(DEMO_IDS.elder, "2026-12-11");
      expect(normal.badAir).toBe(false);
      expect(normal.heat).toBe(false);

      const bad = await getContext(DEMO_IDS.elder, "2026-12-11", { fixtureName: "bad-air" });
      expect(bad.aqi).toBe(250);
      expect(bad.badAir).toBe(true);

      const hot = await getContext(DEMO_IDS.elder, "2026-12-11", { fixtureName: "heat" });
      expect(hot.tempMaxC).toBe(41);
      expect(hot.heat).toBe(true);
    });
  });
});