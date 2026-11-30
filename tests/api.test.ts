import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetStore, readStore, updateStore } from "@/lib/server/store";
import { logMockTelephonyCall, logMockWhatsApp } from "@/lib/server/provider-events";
import { buildSeedData } from "@/lib/server/seed";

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
    process.env.DATA_DIR = prev;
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