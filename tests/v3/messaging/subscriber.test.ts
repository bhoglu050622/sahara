import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { readStore, replaceStore } from "@/lib/server/store";
import { resetSaharaEnvCache } from "@/lib/env";
import { applyV3Seed } from "@/v3/core/seed-v3";
import { runWithStoreContext } from "@/lib/server/store-context";
import {
  flushMessagingQueue,
  handleCallEventForTests,
} from "@/v3/messaging/subscriber";
import { resetEscalationForTests, setEscalationClock, tickEscalation } from "@/lib/server/escalation";
import type { CallEvent } from "@/v3/contracts";
import type { V3WhatsAppMessage } from "@/v3/messaging/message-record";

const tmp = path.join(os.tmpdir(), `sahara-d-msg-${process.pid}`);

function ev(kind: CallEvent["kind"], data?: Record<string, unknown>): CallEvent {
  return {
    id: "ev-1",
    kind,
    callId: "call-test-1",
    elderId: "demo-elder-papa-ji",
    carrier: "fake",
    at: new Date().toISOString(),
    data,
  };
}

describe("messaging subscriber", () => {
  beforeEach(() => {
    process.env.DATA_DIR = tmp;
    process.env.SAHARA_MODE = "demo";
    resetSaharaEnvCache();
    resetEscalationForTests();
    fs.mkdirSync(tmp, { recursive: true });
    replaceStore(applyV3Seed(buildSeedData()));
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
    delete process.env.DATA_DIR;
    resetEscalationForTests();
    resetSaharaEnvCache();
  });

  it("stop then calm_ok produces stop and calm_ok messages", async () => {
    await runWithStoreContext({}, async () => {
      await handleCallEventForTests(ev("stop.keypad"));
      await handleCallEventForTests(ev("calm.result", { result: "fine" }));
      await flushMessagingQueue();
      const msgs = readStore().messages as V3WhatsAppMessage[];
      const kinds = msgs.map((m) => m.waKind);
      expect(kinds).toContain("stop");
      expect(kinds).toContain("calm_ok");
    });
  });

  it("stop then calm_not_ok creates urgent alert and ladder", async () => {
    await runWithStoreContext({}, async () => {
      const t0 = Date.now();
      setEscalationClock(() => t0);
      await handleCallEventForTests(ev("stop.keypad"));
      await handleCallEventForTests(ev("calm.result", { result: "not_fine" }));
      await flushMessagingQueue();
      const alerts = readStore().alerts.filter((a) => a.severity === "urgent");
      expect(alerts.length).toBeGreaterThan(0);
      await tickEscalation();
      const urgent = alerts.at(-1);
      expect(urgent?.ladder?.length).toBeGreaterThan(0);
      const kinds = (readStore().messages as V3WhatsAppMessage[]).map((m) => m.waKind);
      expect(kinds).toContain("calm_not_ok");
    });
  });

  it("red_flag raises urgent within one escalation tick", async () => {
    await runWithStoreContext({}, async () => {
      setEscalationClock(() => Date.now());
      await handleCallEventForTests(ev("redflag.detected", { quote: "chest pain" }));
      await flushMessagingQueue();
      const alert = readStore().alerts.find((a) => a.severity === "urgent");
      expect(alert).toBeTruthy();
      await tickEscalation();
      expect(alert?.ladder?.length).toBeGreaterThan(0);
      const body = (readStore().messages as V3WhatsAppMessage[]).find((m) => m.waKind === "red_flag")?.body;
      expect(body).toMatch(/108/);
    });
  });
});