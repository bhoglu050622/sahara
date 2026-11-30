import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetStore, readStore, updateStore } from "@/lib/server/store";
import { logMockTelephonyCall, logMockWhatsApp } from "@/lib/server/provider-events";
import { buildSeedData, DEMO_IDS } from "@/lib/server/seed";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE } from "@/lib/auth/constants";

describe("store and provider events API data", () => {
  const tmp = path.join(os.tmpdir(), `sahara-test-${process.pid}`);
  const prev = process.env.DATA_DIR;

  beforeEach(() => {
    process.env.DATA_DIR = tmp;
    fs.mkdirSync(tmp, { recursive: true });
    const data = buildSeedData();
    data.events = [];
    fs.writeFileSync(path.join(tmp, "sahara.json"), JSON.stringify(data));
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
  });

  afterEach(() => {
    // Assigning undefined would store the string "undefined", so delete instead.
    if (prev === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prev;
    fs.rmSync(tmp, { recursive: true, force: true });
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
  });

  it("persists provider events on mock telephony", () => {
    const elder = readStore().elders[0];
    const ev = logMockTelephonyCall(elder, "session-1");
    expect(ev.demoNotice).toContain("Demo mode");
    expect(ev.variants?.length).toBeGreaterThan(1);
    expect(readStore().events?.[0]?.kind).toBe("telephony");
  });

  it("logs whatsapp and llm mock payloads", () => {
    logMockWhatsApp(readStore().elders[0].familyWhatsapp, "Summary", "summary", "s2");
    const events = readStore().events ?? [];
    expect(events.some((e) => e.kind === "whatsapp")).toBe(true);
    expect(events[0]?.request.format === "json" || events[0]?.variants?.some((v) => v.provider === "meta")).toBeTruthy();
  });

  it("reset clears events with fresh seed", () => {
    logMockTelephonyCall(readStore().elders[0]);
    resetStore();
    expect(readStore().events).toEqual([]);
  });

  it("reset keeps demo user ids stable so signed-in visitors stay signed in", () => {
    const before = readStore().users.map((u) => u.id).sort();
    resetStore();
    const after = readStore().users.map((u) => u.id).sort();
    expect(after).toEqual(before);
    expect(after).toContain(DEMO_IDS.elderUser);
    expect(readStore().elders[0].id).toBe(DEMO_IDS.elder);
  });

  it("reset keeps accounts created by sign-up", () => {
    updateStore((data) => {
      data.elders.push({ ...data.elders[0], id: "e-new", name: "Kamla Devi", phone: "+919811122233" });
      data.users.push({ id: "u-new", name: "Kamla Devi", phone: "+919811122233", role: "elder", elderId: "e-new", onboardingComplete: true, createdAt: new Date().toISOString() });
      data.users.push({ id: "f-new", name: "Neha", phone: "+919811122244", role: "family", onboardingComplete: true, createdAt: new Date().toISOString() });
      data.familyLinks.push({ id: "l-new", familyUserId: "f-new", elderId: "e-new", createdAt: new Date().toISOString() });
    });
    resetStore();
    const data = readStore();
    expect(data.users.map((u) => u.id)).toEqual(expect.arrayContaining(["u-new", "f-new", DEMO_IDS.familyUser]));
    expect(data.elders.map((e) => e.id)).toEqual(expect.arrayContaining(["e-new", DEMO_IDS.elder]));
    expect(data.familyLinks.some((l) => l.id === "l-new")).toBe(true);
  });

  it("demo elder profile uses the same phones as the demo logins", () => {
    const elder = buildSeedData().elders[0];
    expect(elder.phone).toBe(DEMO_ELDER_PHONE);
    expect(elder.familyWhatsapp).toBe(DEMO_FAMILY_PHONE);
  });

  it("acknowledges alert via store update pattern", () => {
    updateStore((data) => {
      data.alerts.push({
        id: "a1",
        elderId: data.elders[0].id,
        sessionId: null,
        severity: "urgent",
        reason: "dizzy",
        quote: "chakkar",
        createdAt: new Date().toISOString(),
        acknowledged: false,
      });
    });
    updateStore((data) => {
      const a = data.alerts.find((x) => x.id === "a1");
      if (a) a.acknowledged = true;
    });
    expect(readStore().alerts.find((a) => a.id === "a1")?.acknowledged).toBe(true);
  });
});
describe("store location", () => {
  it("follows DATA_DIR set after the store module was imported", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-late-"));
    const prev = process.env.DATA_DIR;
    try {
      process.env.DATA_DIR = dir;
      delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
      readStore();
      expect(fs.existsSync(path.join(dir, "sahara.json"))).toBe(true);
    } finally {
      if (prev === undefined) delete process.env.DATA_DIR;
      else process.env.DATA_DIR = prev;
      delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
