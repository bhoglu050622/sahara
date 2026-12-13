import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dateKey, shiftDateKey } from "@/lib/dates";
import { computeStats, statsFingerprint } from "@/lib/stats";
import { buildSeedData, demoElderStatsSnapshot, seedRollingShape, DEMO_IDS } from "@/lib/server/seed";
import { clearStoreSlotsForTests, readStore, reseedActiveStore } from "@/lib/server/store";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE } from "@/lib/auth/constants";
import { runWithStoreContext } from "@/lib/server/store-context";
import { SBX_COOKIE } from "@/lib/server/store-context";
import { SESSION_COOKIE } from "@/lib/auth/constants";

const jars = vi.hoisted(() => ({ current: new Map<string, string>() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jars.current.has(n) ? { name: n, value: jars.current.get(n)! } : undefined),
    set: (a: string | { name: string; value: string }, b?: string) =>
      typeof a === "string" ? jars.current.set(a, b ?? "") : jars.current.set(a.name, a.value),
  }),
}));

const tmpRoot = path.join(os.tmpdir(), `sahara-sbx-${process.pid}`);
const prevDataDir = process.env.DATA_DIR;

beforeEach(() => {
  process.env.DATA_DIR = tmpRoot;
  fs.mkdirSync(tmpRoot, { recursive: true });
  clearStoreSlotsForTests();
  jars.current = new Map();
});

afterEach(() => {
  clearStoreSlotsForTests();
  fs.rmSync(tmpRoot, { recursive: true, force: true });
  if (prevDataDir === undefined) delete process.env.DATA_DIR;
  else process.env.DATA_DIR = prevDataDir;
});

const json = (b: object) => ({ method: "POST", body: JSON.stringify(b), headers: { "Content-Type": "application/json" } });

describe("sandbox demo data (WP-03)", () => {
  it("isolates two demo browsers", async () => {
    const { POST: demo } = await import("@/app/api/auth/demo/route");
    const { PUT: elderPut } = await import("@/app/api/elder/route");
    const { GET: elderGet } = await import("@/app/api/elder/route");

    jars.current = new Map();
    const a = await demo(new Request("http://x/api/auth/demo", json({ role: "elder" })));
    expect(a.ok).toBe(true);
    const aJar = new Map(jars.current);

    jars.current = new Map();
    const b = await demo(new Request("http://x/api/auth/demo", json({ role: "elder" })));
    expect(b.ok).toBe(true);
    const bJar = new Map(jars.current);
    expect(aJar.get(SBX_COOKIE)).not.toBe(bJar.get(SBX_COOKIE));

    jars.current = aJar;
    const rename = await elderPut(
      new Request("http://x/api/elder", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: `${SESSION_COOKIE}=${aJar.get(SESSION_COOKIE)}` },
        body: JSON.stringify({
          name: "Shyam Sundar Prasad",
          salutation: "Sandbox A only",
          phone: DEMO_ELDER_PHONE,
          language: "hindi",
          callTime: "07:30",
          condition: "knee_pain",
          city: "Indore (Vijay Nagar)",
          familyName: "Rohit Prasad",
          familyRelation: "Bhatija · Indian Army, Udhampur",
          familyWhatsapp: DEMO_FAMILY_PHONE,
        }),
      }),
    );
    expect(rename.ok).toBe(true);

    jars.current = bJar;
    const other = await elderGet(
      new Request("http://x/api/elder", {
        headers: { Cookie: `${SESSION_COOKIE}=${bJar.get(SESSION_COOKIE)}` },
      }),
    );
    const elder = ((await other.json()) as { elder: { salutation: string } }).elder;
    expect(elder.salutation).toBe("Papa ji");
  });

  it("reseed local twice yields identical rolling shape aside from calendar dates", () => {
    const now1 = new Date("2026-12-05T02:00:00.000Z");
    const now2 = new Date("2026-12-09T18:00:00.000Z");
    let first: ReturnType<typeof seedRollingShape>;
    runWithStoreContext({}, () => {
      clearStoreSlotsForTests();
      first = seedRollingShape(reseedActiveStore(now1), dateKey(now1));
    });
    runWithStoreContext({}, () => {
      clearStoreSlotsForTests();
      const second = seedRollingShape(reseedActiveStore(now2), dateKey(now2));
      expect(second).toEqual(first);
    });
  });

  it("live reseed script refuses without --i-have-amans-ok", () => {
    const res = spawnSync("npx", ["tsx", "scripts/reseed.mts", "--target=live", "--confirm"], {
      env: { ...process.env, DATA_DIR: tmpRoot },
      cwd: process.cwd(),
      encoding: "utf8",
    });
    expect(res.status).toBe(2);
    expect(res.stderr).toContain("Live reseed refused");
  });

  it("demo reset restores golden stats snapshot", async () => {
    vi.stubEnv("SAHARA_MODE", "demo");
    const now = new Date("2026-12-10T02:00:00.000Z");
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const golden = demoElderStatsSnapshot(now);
    runWithStoreContext({}, () => {
      reseedActiveStore(now);
    });
    const { POST: demo } = await import("@/app/api/auth/demo/route");
    await demo(new Request("http://x/api/auth/demo", json({ role: "family" })));
    const { POST: reset } = await import("@/app/api/demo/reset/route");
    const res = await reset(new Request("http://x/api/demo/reset", { method: "POST" }));
    expect(res.ok).toBe(true);
    runWithStoreContext({}, () => {
      const store = readStore();
      const sessions = store.sessions.filter((s) => s.elderId === DEMO_IDS.elder);
      const alerts = store.alerts.filter((a) => a.elderId === DEMO_IDS.elder);
      expect(statsFingerprint(sessions, alerts, dateKey(now))).toEqual(golden);
    });
    vi.useRealTimers();
  });

  it("fresh seed shows meaningful 3×3 week progress", () => {
    const now = new Date("2026-12-10T02:00:00.000Z");
    const data = buildSeedData(now);
    const stats = computeStats(
      data.sessions.filter((s) => s.elderId === DEMO_IDS.elder),
      data.alerts.filter((a) => a.elderId === DEMO_IDS.elder),
      dateKey(now),
    );
    expect(stats.threeByThree.safeDays).toBeGreaterThanOrEqual(3);
    expect(stats.threeByThree.safeDays).toBe(6);
    expect(stats.threeByThree.met).toBe(true);
    expect(data.alerts.some((a) => a.severity === "urgent" && !a.acknowledged)).toBe(true);
  });
});