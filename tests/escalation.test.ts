import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { clearStoreSlotsForTests, readStore, updateStore } from "@/lib/server/store";
import { formatDateTimeIST } from "@/lib/dates";
import {
  acknowledgeEscalation,
  enqueueEscalationLadder,
  resetEscalationForTests,
  setEscalationClock,
  tickEscalation,
} from "@/lib/server/escalation";
import { buildEscalationTimelineRows } from "@/lib/escalation-display";
import type { Alert, Elder } from "@/lib/types";
import { randomUUID } from "node:crypto";

vi.mock("@/lib/server/providers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/providers")>();
  return {
    ...actual,
    sendWhatsApp: vi.fn(async () => ({ provider: "mock", status: "simulated" as const })),
    telephonyProvider: () => "mock" as const,
  };
});

const { sendWhatsApp } = await import("@/lib/server/providers");

function urgentAlert(elderId: string, category = "chest", createdAt?: string): Alert {
  const now = createdAt ?? new Date().toISOString();
  return {
    id: randomUUID(),
    elderId,
    sessionId: randomUUID(),
    severity: "urgent",
    reason: "Chest pain",
    quote: "seene mein dard",
    createdAt: now,
    acknowledged: false,
    escalationState: "open",
    dedupeKey: `${elderId}:${category}:2026-12-11`,
    ladder: [],
  };
}

describe("escalation ladder", () => {
  const tmp = path.join(os.tmpdir(), `sahara-escalation-${process.pid}`);
  const prevDir = process.env.DATA_DIR;
  let elder: Elder;
  let t0: number;

  beforeEach(() => {
    vi.mocked(sendWhatsApp).mockClear();
    process.env.DATA_DIR = tmp;
    process.env.SAHARA_MODE = "demo";
    delete process.env.SAHARA_DEMO_RUNG;
    fs.mkdirSync(tmp, { recursive: true });
    fs.writeFileSync(path.join(tmp, "sahara.json"), JSON.stringify(buildSeedData()));
    clearStoreSlotsForTests();
    resetEscalationForTests();
    elder = readStore().elders.find((e) => e.id === "demo-elder-papa-ji")!;
    t0 = Date.parse("2026-12-11T02:11:00.000Z"); // 07:41 IST
    setEscalationClock(() => t0);
  });

  afterEach(() => {
    resetEscalationForTests();
    if (prevDir === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prevDir;
    fs.rmSync(tmp, { recursive: true, force: true });
    clearStoreSlotsForTests();
  });

  it("runs four ladder steps at T+0, +2, +5, +10 min without ack", async () => {
    const alert = urgentAlert(elder.id, "chest", new Date(t0).toISOString());
    updateStore((data) => {
      data.alerts.push(alert);
    });
    await enqueueEscalationLadder(alert, elder, { primaryWhatsAppAlreadySent: true });

    const offsets = [0, 2, 5, 10];
    for (const min of offsets) {
      setEscalationClock(() => t0 + min * 60_000);
      await tickEscalation();
    }

    const stored = readStore().alerts.find((a) => a.id === alert.id)!;
    const executedOffsets = (stored.ladder ?? [])
      .filter((e) => e.executedAt)
      .map((e) => Math.round((Date.parse(e.executedAt!) - t0) / 60_000));
    expect(executedOffsets).toEqual([0, 2, 5, 10]);
    expect(stored.escalationState).toBe("exhausted");
    expect(stored.acknowledged).toBe(false);
  });

  it("stops at T+0 when acked at T+1 min (no T+2 step)", async () => {
    const alert = urgentAlert(elder.id, "chest", new Date(t0).toISOString());
    updateStore((data) => {
      data.alerts.push(alert);
    });
    await enqueueEscalationLadder(alert, elder, { primaryWhatsAppAlreadySent: true });

    setEscalationClock(() => t0 + 60_000);
    await acknowledgeEscalation(alert.id);

    setEscalationClock(() => t0 + 2 * 60_000);
    await tickEscalation();
    setEscalationClock(() => t0 + 10 * 60_000);
    await tickEscalation();

    const stored = readStore().alerts.find((a) => a.id === alert.id)!;
    const executedOffsets = (stored.ladder ?? [])
      .filter((e) => e.executedAt)
      .map((e) => Math.round((Date.parse(e.executedAt!) - t0) / 60_000));
    expect(executedOffsets).toEqual([0]);
    expect(stored.escalationState).toBe("acked");
    expect(stored.acknowledged).toBe(true);
  });

  it("dedupes duplicate urgent alerts within 10 minutes to one ladder", async () => {
    const iso = new Date(t0).toISOString();
    const a1 = urgentAlert(elder.id, "chest", iso);
    updateStore((data) => {
      data.alerts.push(a1);
    });

    const first = await enqueueEscalationLadder(a1, elder, { primaryWhatsAppAlreadySent: true });

    const a2 = { ...urgentAlert(elder.id, "chest", iso), id: randomUUID(), sessionId: randomUUID() };
    updateStore((data) => {
      data.alerts.push(a2);
    });
    const second = await enqueueEscalationLadder(a2, elder, { primaryWhatsAppAlreadySent: true });

    expect(first.enqueued).toBe(true);
    expect(second.enqueued).toBe(false);
    expect(second.alertId).toBe(a1.id);
  });

  it("timeline rows use IST formatting for each executed step", () => {
    const at = "2026-12-11T02:13:00.000Z";
    const alert: Alert = {
      ...urgentAlert(elder.id),
      ladder: [
        {
          step: "primary_whatsapp",
          scheduledAt: at,
          executedAt: at,
          channel: "whatsapp",
          detail: "Urgent alert to Rohit ji (primary)",
        },
        {
          step: "secondary_whatsapp",
          scheduledAt: "2026-12-11T02:15:00.000Z",
          executedAt: "2026-12-11T02:15:00.000Z",
          channel: "whatsapp",
          detail: "Urgent alert to Savita ji (secondary)",
        },
      ],
    };
    const rows = buildEscalationTimelineRows(alert);
    expect(rows.length).toBe(2);
    for (const row of rows) {
      expect(row.timeIst).toBe(formatDateTimeIST(row.executedAt, "hi"));
      expect(row.timeIst).toMatch(/\d{1,2}:\d{2}/);
    }
  });

  it("never places outbound telephony to 112 (code guard + mock calls)", async () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src/lib/server/escalation.ts"), "utf8");
    expect(src).not.toMatch(/To:\s*["']\+?9112|tel:112|Calls\.json.*112/);

    const alert = urgentAlert(elder.id);
    updateStore((data) => {
      data.alerts.push(alert);
    });
    process.env.SAHARA_DEMO_RUNG = "0";
    await enqueueEscalationLadder(alert, elder, { primaryWhatsAppAlreadySent: true });
    setEscalationClock(() => t0);
    await tickEscalation();

    const events = readStore().events ?? [];
    const dialTargets = events
      .filter((e) => e.kind === "telephony")
      .flatMap((e) => {
        const body = e.request.body;
        if (typeof body === "object" && body && "To" in body) return [String((body as { To?: string }).To)];
        return [];
      });
    for (const to of dialTargets) {
      expect(to.replace(/\D/g, "")).not.toBe("112");
    }
  });
});