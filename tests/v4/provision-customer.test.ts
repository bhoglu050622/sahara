import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { clearStoreSlotsForTests, readStore, replaceStore } from "@/lib/server/store";
import {
  provisionRealCustomer,
  REAL_ELDER_PHONE,
  REAL_FAMILY_PHONE,
} from "@/v4/server/provision-customer";
import { CAST } from "@/v4/contracts";

const dirs: string[] = [];

describe("provisionRealCustomer", () => {
  const prevData = process.env.DATA_DIR;

  beforeEach(() => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-provision-"));
    dirs.push(dir);
    process.env.DATA_DIR = dir;
    clearStoreSlotsForTests();
    const seed = buildSeedData();
    replaceStore(seed);
  });

  afterEach(() => {
    if (prevData === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prevData;
    for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
    clearStoreSlotsForTests();
  });

  it("is idempotent and does not delete unrelated demo records", () => {
    const before = readStore();
    const demoElderCount = before.elders.length;
    const demoSessionCount = before.sessions.length;

    const data1 = readStore();
    const r1 = provisionRealCustomer(data1);
    replaceStore(data1);
    expect(r1.created.length).toBeGreaterThan(0);

    const mid = readStore();
    expect(mid.elders.length).toBeGreaterThanOrEqual(demoElderCount);
    expect(mid.sessions.length).toBe(demoSessionCount);

    const data2 = readStore();
    const r2 = provisionRealCustomer(data2);
    replaceStore(data2);
    expect(r2.updated.length).toBeGreaterThan(0);
    expect(r2.created).toEqual([]);

    const after = readStore();
    const rohit = after.users.find((u) => u.phone === REAL_FAMILY_PHONE && u.role === "family");
    expect(rohit?.name).toBe(CAST.son.name.en);
    expect(rohit?.onboardingComplete).toBe(true);

    const papa = after.elders.find((e) => e.phone === REAL_ELDER_PHONE);
    expect(papa?.name).toBe("Papa ji");
    expect(papa?.language).toBe("hindi");
    expect(papa?.isDemo).toBe(false);

    const link = after.familyLinks?.find((l) => l.familyUserId === rohit?.id && l.elderId === papa?.id);
    expect(link).toBeTruthy();

    const clinician = after.clinicians?.find((c) => c.name === CAST.physio.name.en);
    expect(clinician?.role).toBe("physio");

    const program = after.programs?.find((p) => p.elderId === papa?.id && p.status === "active");
    expect(program?.clinicianId).toBe(clinician?.id);
  });
});