import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readStore } from "@/lib/server/store";
import { reseedV3Canonical } from "@/v3/core/seed-v3";
import { DEMO_IDS } from "@/lib/auth/constants";
import { KEYS, type FlowState } from "@/v3/contracts";
import { clearTelephonyForTests, saveFlowState } from "@/v3/telephony/persist";
import { startFlow } from "@/v3/domain/flow";
import { resolvePlan } from "@/v3/domain/plan";
import { baseExt, demoProgram, DEMO_DATE_SUN, resolveInput, returningHistory } from "../domain/fixtures";
import { POST as gatewayStart } from "@/app/api/v3/telephony/gateway/start/route";
import { POST as gatewayInput } from "@/app/api/v3/telephony/gateway/[callId]/input/route";
import { withV3Store } from "@/v3/core/repo";

function adminHeaders(): HeadersInit {
  return {
    "content-type": "application/json",
    "x-sahara-admin-token": "gw-test-admin",
  };
}

async function gwInput(callId: string, input: Record<string, unknown>) {
  return gatewayInput(
    new Request("http://localhost", {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify({ carrier: "vobiz_stream", input }),
    }),
    { params: Promise.resolve({ callId }) },
  );
}

describe("gateway flow sequences (real stepFlow)", () => {
  beforeAll(() => {
    reseedV3Canonical();
    process.env.SAHARA_ADMIN_TOKEN = "gw-test-admin";
  });

  beforeEach(() => {
    clearTelephonyForTests();
  });

  async function startCall(): Promise<string> {
    const res = await gatewayStart(
      new Request("http://localhost/api/v3/telephony/gateway/start", {
        method: "POST",
        headers: adminHeaders(),
        body: JSON.stringify({ elderId: DEMO_IDS.elder, carrier: "vobiz_stream" }),
      }),
    );
    const { callId } = (await res.json()) as { callId: string };
    return callId;
  }

  it("red-flag speech ends in red_flag phase", async () => {
    const callId = await startCall();
    const res = await gwInput(callId, {
      type: "speech",
      text: "seene mein bahut tez dard",
      final: true,
      confidence: 0.92,
    });
    const out = (await res.json()) as { next: { phase: string }; hangup: boolean };
    expect(out.next.phase).toBe("red_flag");
    expect(out.hangup).toBe(true);
    const events = readStore().callEvents ?? [];
    expect(events.some((e) => e.callId === callId && e.kind === "redflag.detected")).toBe(true);
  });

  it("pain digit 4 emits plan.adjusted", async () => {
    withV3Store((data) => {
      const ext = data.elderExt?.[DEMO_IDS.elder];
      if (ext?.programId) return;
      if (ext) ext.programId = data.programs?.[0]?.id;
    });
    const callId = await startCall();
    await gwInput(callId, { type: "dtmf", digit: KEYS.YES });
    const res = await gwInput(callId, { type: "dtmf", digit: "4" });
    const out = (await res.json()) as { events: { kind: string }[] };
    expect(out.events.some((e) => e.kind === "plan.adjusted")).toBe(true);
    expect(out.events.some((e) => e.kind === "pain.scored")).toBe(true);
  });

  it("medicine and memory steps via gateway input on seeded flow state", async () => {
    const program = demoProgram();
    const ext = baseExt({
      elderId: DEMO_IDS.elder,
      programId: program.id,
      medicines: [{ id: "med-bp", name: "BP", spoken: { en: "BP", hi: "BP" }, time: "08:00" }],
    });
    const plan = resolvePlan(
      resolveInput({
        elder: { id: DEMO_IDS.elder, name: "Papa ji" },
        ext,
        program,
        history: returningHistory(),
        date: DEMO_DATE_SUN,
      }),
    );
    expect(plan.steps).toContain("medicine_check");
    expect(plan.steps).toContain("memory_check");

    const callId = "gw-med-mem-1";
    withV3Store((data) => {
      data.callPlans!.push(plan);
      data.calls!.push({
        id: callId,
        elderId: DEMO_IDS.elder,
        carrier: "vobiz_stream",
        planId: plan.id,
        phase: "in_session",
        startedAt: new Date().toISOString(),
        reason: "manual",
      });
    });

    const medStep = plan.steps.indexOf("medicine_check");
    saveFlowState(callId, {
      ...startFlow(plan, callId).next,
      stepIndex: medStep,
      medIndex: 0,
      expect: "yes_no",
    } as FlowState);

    await gwInput(callId, { type: "dtmf", digit: KEYS.YES });
    let events = readStore().callEvents ?? [];
    expect(events.some((e) => e.callId === callId && e.kind === "medicine.ack")).toBe(true);

    const memStep = plan.steps.indexOf("memory_check");
    const recallDigits = "427";
    saveFlowState(callId, {
      ...startFlow(plan, callId).next,
      stepIndex: memStep,
      memoryDigits: recallDigits,
      digitBuffer: recallDigits,
      orientationDone: false,
      expect: "yes_no",
    } as FlowState);
    await gwInput(callId, { type: "dtmf", digit: KEYS.YES });
    events = readStore().callEvents ?? [];
    expect(events.some((e) => e.callId === callId && e.kind === "memory.result")).toBe(true);
  });
});