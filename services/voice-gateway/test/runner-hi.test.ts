import { describe, expect, it } from "vitest";
import { personaSttScript } from "../../../tools/call-sim/personas";
import { FakeCarrierSession } from "../src/carriers/fake";
import { CallRunner, assertStopClearWithin } from "../src/runner";
import { StubStt } from "../src/stt/stub";
import type { GatewayElderContext } from "../src/web-client";

const heroContext: GatewayElderContext = {
  elderId: "demo-elder-papa-ji",
  salutation: "Papa ji",
  name: "Shyam Sundar Prasad",
  language: "hindi",
  callLocale: "hi",
  callTime: "07:30",
  condition: "knee_pain",
  familyName: "Rohit",
  ledgerConsentGranted: true,
  sessionDate: "2026-12-11",
};

describe("call runner · hi persona (stub STT)", () => {
  it("completes the golden Hindi morning script", async () => {
    const posted: { status: string }[] = [];
    const runner = new CallRunner({
      loadContext: async () => heroContext,
      postAlert: async () => {},
      postSession: async (body) => {
        posted.push({ status: body.session.status });
        return { id: body.callId, status: body.session.status };
      },
    });
    const meta = {
      callId: "call-hi-golden",
      elderId: heroContext.elderId,
      carrier: "fake" as const,
      encoding: "mulaw8k" as const,
      persona: "hi",
    };
    const carrier = new FakeCarrierSession(meta);
    const stt = new StubStt(personaSttScript("hi"));
    await runner.begin(meta, carrier, stt);

    for (let t = 0; t <= 10_000; t += 50) {
      runner.tick(t);
      stt.tick(t);
      if (runner.getState()?.ended) break;
    }
    await new Promise((r) => setTimeout(r, 30));

    expect(runner.getState()?.status).toBe("completed");
    expect(runner.getState()?.exercisesDone).toBe(4);
    expect(posted.at(-1)?.status).toBe("completed");
  });

  it("posts incomplete when the carrier hangs up mid-call", async () => {
    let postedStatus = "";
    const runner = new CallRunner({
      loadContext: async () => heroContext,
      postAlert: async () => {},
      postSession: async (body) => {
        postedStatus = body.session.status;
        return { id: body.callId, status: body.session.status };
      },
    });
    const meta = {
      callId: "call-hangup-mid",
      elderId: heroContext.elderId,
      carrier: "fake" as const,
      encoding: "mulaw8k" as const,
    };
    const carrier = new FakeCarrierSession(meta);
    const stt = new StubStt(personaSttScript("hangup-mid"));
    await runner.begin(meta, carrier, stt);
    for (let t = 0; t <= 3_000; t += 50) {
      runner.tick(t);
      stt.tick(t);
    }
    await runner.onHangup(true);
    expect(postedStatus).toBe("incomplete");
  });

  it("clears audio within 300 ms after interim ruko", async () => {
    const runner = new CallRunner({
      loadContext: async () => heroContext,
      postAlert: async () => {},
      postSession: async (body) => ({ id: body.callId, status: body.session.status }),
    });
    const meta = {
      callId: "call-interrupter",
      elderId: heroContext.elderId,
      carrier: "fake" as const,
      encoding: "mulaw8k" as const,
    };
    const carrier = new FakeCarrierSession(meta);
    const stt = new StubStt(personaSttScript("interrupter"));
    await runner.begin(meta, carrier, stt);
    for (let t = 0; t <= 4_000; t += 10) {
      runner.tick(t);
      stt.tick(t);
    }
    assertStopClearWithin(runner.metrics, 300);
    expect(carrier.plays.length).toBeGreaterThan(0);
  });
});