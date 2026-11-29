import { describe, expect, it } from "vitest";
import type { EngineConfig } from "@/lib/conversation/engine";
import { latestAlertMessage } from "@/lib/messages";
import { computeStats } from "@/lib/stats";
import { planTourCall, saharaLineDelay, sessionPayload, TOUR_CHAPTERS, tourTotalMs } from "@/lib/tour";
import type { Alert, SessionRecord, WhatsAppMessage } from "@/lib/types";

const knee: EngineConfig = { salutation: "Taya ji", condition: "knee_pain", language: "hindi", callTime: "07:30" };

describe("judge tour plan", () => {
  it("has six chapters in story order", () => {
    expect(TOUR_CHAPTERS.map((c) => c.id)).toEqual(["problem", "call", "safety", "family", "dashboard", "proof"]);
  });

  it("plays the real engine to a dizzy safety stop", () => {
    const plan = planTourCall(knee);
    expect(plan.finalState.status).toBe("stopped");
    expect(plan.finalState.redFlag?.category).toBe("dizzy");
    const flagged = plan.frames.find((f) => f.kind === "elder" && f.redFlag);
    expect(flagged?.line.text).toMatch(/chakkar/);
    const safetyLines = plan.frames.filter((f) => f.chapter === "safety" && f.kind === "sahara");
    expect(safetyLines.some((f) => /Ruk jaiye/i.test(f.line.text))).toBe(true);
    expect(plan.frames.filter((f) => f.chapter === "call").length).toBeGreaterThan(5);
  });

  it("frame timestamps increase and match the summed delays", () => {
    const plan = planTourCall(knee);
    let at = 0;
    for (const f of plan.frames) {
      at += f.delayMs;
      expect(f.line.at).toBe(at);
    }
    expect(plan.callMs).toBe(at);
  });

  it("fits the tour in roughly 90 seconds", () => {
    const total = tourTotalMs(planTourCall(knee));
    expect(total).toBeGreaterThan(75_000);
    expect(total).toBeLessThan(105_000);
  });

  it("line delay scales with text but is clamped", () => {
    expect(saharaLineDelay("Ek...", true)).toBe(500);
    expect(saharaLineDelay("Hi", false)).toBe(1000);
    expect(saharaLineDelay("x".repeat(500), false)).toBe(2400);
  });

  it("builds a session payload the API accepts", () => {
    const plan = planTourCall(knee);
    const p = sessionPayload(plan.finalState, [], new Date("2026-11-29T02:00:00Z"), new Date("2026-11-29T02:01:00Z"));
    expect(p.status).toBe("stopped");
    expect(p.redFlag?.category).toBe("dizzy");
    expect(p.exercisesDone).toBeGreaterThanOrEqual(1);
    expect(p.startedAt).toBe("2026-11-29T02:00:00.000Z");
  });
});

describe("shared helpers", () => {
  const msg = (id: string, kind: WhatsAppMessage["kind"], createdAt: string, direction?: "inbound"): WhatsAppMessage => ({
    id,
    elderId: "e",
    sessionId: null,
    to: "+91",
    toName: "Rohit",
    body: id,
    kind,
    provider: "mock",
    status: "simulated",
    createdAt,
    direction,
  });

  it("latestAlertMessage picks the newest outbound alert regardless of order", () => {
    const list = [
      msg("today", "alert", "2026-11-29T05:00:00Z"),
      msg("old", "alert", "2026-11-23T05:00:00Z"),
      msg("summary", "summary", "2026-11-29T06:00:00Z"),
      msg("reply", "alert", "2026-11-29T07:00:00Z", "inbound"),
    ];
    expect(latestAlertMessage(list)?.id).toBe("today");
    expect(latestAlertMessage([...list].reverse())?.id).toBe("today");
    expect(latestAlertMessage([])).toBeUndefined();
  });

  it("computeStats counts open alerts and the completed streak", () => {
    const s = (date: string, status: SessionRecord["status"]) => ({ date, status, painBefore: null, painAfter: null }) as SessionRecord;
    const alerts = [{ acknowledged: false }, { acknowledged: true }] as Alert[];
    const stats = computeStats([s("2026-11-29", "completed"), s("2026-11-28", "completed"), s("2026-11-27", "stopped")], alerts, "2026-11-29");
    expect(stats.streak).toBe(2);
    expect(stats.weekDone).toBe(2);
    expect(stats.openAlerts).toBe(1);
    expect(stats.avgDrop).toBeNull();
  });
});
