import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetSaharaEnvCache } from "@/lib/env";
import {
  EXOTEL_IVR_CLIP_SEQUENCE_HAPPY,
  advanceExotelIvr,
  advanceExotelIvrAfterMoveOk,
  clearExotelIvrSessionsForTests,
  exotelIvrFallbackEnabled,
  exotelIvrTelecomStage,
  handleExotelDtmfDuringGather,
  initialExotelIvrSession,
  playbackClipsForStep,
  vobizFinaleGo,
} from "@/lib/server/exotel-ivr";

describe("exotel IVR fallback gating", () => {
  const prevGo = process.env.SAHARA_VOBIZ_FINALE_GO;

  afterEach(() => {
    if (prevGo === undefined) delete process.env.SAHARA_VOBIZ_FINALE_GO;
    else process.env.SAHARA_VOBIZ_FINALE_GO = prevGo;
  });

  it("is disabled when Vobiz finale is GO", () => {
    process.env.SAHARA_VOBIZ_FINALE_GO = "go";
    expect(vobizFinaleGo()).toBe(true);
    expect(exotelIvrFallbackEnabled()).toBe(false);
  });

  it("is enabled on NO-GO in live mode", () => {
    delete process.env.SAHARA_VOBIZ_FINALE_GO;
    process.env.SAHARA_MODE = "live";
    resetSaharaEnvCache();
    expect(vobizFinaleGo()).toBe(false);
    expect(exotelIvrFallbackEnabled()).toBe(true);
    delete process.env.SAHARA_MODE;
    resetSaharaEnvCache();
  });
});

describe("exotel IVR flow (keypad, clips)", () => {
  const alerts: { severity: string; reason: string; elderId: string }[] = [];

  beforeEach(() => {
    clearExotelIvrSessionsForTests();
    alerts.length = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ alert: { id: "a1" } }), { status: 201 })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("happy path reaches done with gate and two move count blocks", async () => {
    let session = initialExotelIvrSession({ callSid: "c-happy", elderId: "elder-1" });
  session = (await advanceExotelIvr(session, undefined)).session;
    expect(playbackClipsForStep("greeting")).toEqual(["greeting.open"]);
    expect(EXOTEL_IVR_CLIP_SEQUENCE_HAPPY).toContain("count.tick");

    session = (await advanceExotelIvr(session, "1")).session;
    session = (await advanceExotelIvr(session, "1")).session;
    session = (await advanceExotelIvr(session, "1")).session;
    expect(session.step).toBe("gather_move1");

    session = (await advanceExotelIvrAfterMoveOk(session, "1"));
    expect(session.step).toBe("gather_move2");

    session = (await advanceExotelIvrAfterMoveOk(session, "1"));
    session = (await advanceExotelIvr(session, undefined)).session;
    expect(session.step).toBe("done");
    expect(session.ended).toBe(true);
  });

  it("DTMF 9 during gather stops and posts an alert", async () => {
    let session = initialExotelIvrSession({ callSid: "c-stop", elderId: "elder-1" });
    for (let i = 0; i < 4; i++) {
      session = (await advanceExotelIvr(session, i > 0 ? "1" : undefined)).session;
    }
    expect(session.awaitingDigits).toBe(true);

    const stop = await handleExotelDtmfDuringGather(session, "9", async (body) => {
      alerts.push(body);
    });
    expect(stop.halted).toBe(true);
    expect(stop.clips).toContain("gentle.user_stop");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.severity).toBe("info");
    expect(alerts[0]?.reason).toMatch(/ruk/i);
  });

  it("DTMF 2 during gather stops and posts urgent keypad pain alert", async () => {
    let session = initialExotelIvrSession({ callSid: "c-pain", elderId: "elder-1" });
    for (let i = 0; i < 4; i++) {
      session = (await advanceExotelIvr(session, i > 0 ? "1" : undefined)).session;
    }
    const stop = await handleExotelDtmfDuringGather(session, "2", async (body) => {
      alerts.push(body);
    });
    expect(stop.halted).toBe(true);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.severity).toBe("urgent");
    expect(alerts[0]?.reason).toMatch(/dard|pain/i);
  });

  it("maps IVR step to telecom ladder stages", () => {
    expect(exotelIvrTelecomStage("greeting")).toBe("answered");
    expect(exotelIvrTelecomStage("gather_gate")).toBe("gather");
    expect(exotelIvrTelecomStage("halted")).toBe("safety_halt");
    expect(exotelIvrTelecomStage("done")).toBe("hangup");
  });
});