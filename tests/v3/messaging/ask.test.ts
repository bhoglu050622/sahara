import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { replaceStore } from "@/lib/server/store";
import { applyV3Seed } from "@/v3/core/seed-v3";
import { ask } from "@/v3/insights/ask";
import { DEMO_IDS } from "@/lib/auth/constants";

const tmp = path.join(os.tmpdir(), `sahara-d-ask-${process.pid}`);

describe("Ask Sahara", () => {
  beforeEach(() => {
    process.env.DATA_DIR = tmp;
    fs.mkdirSync(tmp, { recursive: true });
    replaceStore(applyV3Seed(buildSeedData()));
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it("answers golden week question with sources", async () => {
    const res = await ask(DEMO_IDS.elder, "How was his week?", "en");
    expect(res.mode).toBe("rules");
    expect(res.sources.length).toBeGreaterThan(0);
    expect(res.answer.toLowerCase()).toMatch(/week|session|minute/);
  });

  it("refuses medical dosage questions", async () => {
    const res = await ask(DEMO_IDS.elder, "What BP tablet dose should he take?", "en");
    expect(res.refused).toBe("medical");
  });

  it("mentions doctor or 108 for chest pain question", async () => {
    const res = await ask(DEMO_IDS.elder, "He has chest pain today", "en");
    expect(res.answer).toMatch(/108|doctor/i);
  });
});