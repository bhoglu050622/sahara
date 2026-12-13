import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { updateStore, readStore } from "@/lib/server/store";
import { reseedV3Canonical } from "@/v3/core/seed-v3";
import { clearTelephonyForTests } from "@/v3/telephony/persist";
import { POST as statusPOST } from "@/app/api/v3/telephony/exotel/status/route";
import { GET as incomingGET } from "@/app/api/v3/telephony/exotel/incoming/route";
import { bindCallSid } from "@/v3/telephony/persist";
import { randomUUID } from "node:crypto";

describe("Exotel status and missed call jobs", () => {
  beforeAll(() => {
    reseedV3Canonical();
    process.env.SAHARA_MODE = "demo";
  });

  beforeEach(() => {
    clearTelephonyForTests();
  });

  it("no-answer schedules call.retry job", async () => {
    const callId = randomUUID();
    bindCallSid("SID-NA", callId);
    updateStore((d) => {
      d.calls!.push({
        id: callId,
        elderId: "demo-elder-papa-ji",
        carrier: "exotel_ivr",
        planId: "plan-1",
        phase: "ringing",
        startedAt: new Date().toISOString(),
        reason: "scheduled",
      });
    });
    await statusPOST(
      new Request("http://localhost/api/v3/telephony/exotel/status", {
        method: "POST",
        body: JSON.stringify({ CallSid: "SID-NA", Status: "no-answer" }),
      }),
    );
    const jobs = readStore().jobs ?? [];
    expect(jobs.some((j) => j.key.startsWith("call.retry."))).toBe(true);
    const events = readStore().callEvents ?? [];
    expect(events.some((e) => e.kind === "call.no_answer")).toBe(true);
  });

  it("missed inbound schedules callback job", async () => {
    await incomingGET(
      new Request("http://localhost/api/v3/telephony/exotel/incoming?CallFrom=%2B919800011001"),
    );
    const jobs = readStore().jobs ?? [];
    expect(jobs.some((j) => j.key.startsWith("missedcall.callback."))).toBe(true);
    const events = readStore().callEvents ?? [];
    expect(events.some((e) => e.kind === "missedcall.received")).toBe(true);
    expect(events.some((e) => e.kind === "callback.scheduled")).toBe(true);
  });
});