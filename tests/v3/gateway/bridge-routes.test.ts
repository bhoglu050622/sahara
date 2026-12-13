import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readStore } from "@/lib/server/store";
import { reseedV3Canonical } from "@/v3/core/seed-v3";
import { DEMO_IDS } from "@/lib/auth/constants";
import { KEYS } from "@/v3/contracts";
import { clearTelephonyForTests } from "@/v3/telephony/persist";
import { POST as gatewayStart } from "@/app/api/v3/telephony/gateway/start/route";
import { POST as gatewayInput } from "@/app/api/v3/telephony/gateway/[callId]/input/route";
import { startCall } from "@/v3/telephony/start";

function adminHeaders(): HeadersInit {
  return {
    "content-type": "application/json",
    "x-sahara-admin-token": "gw-test-admin",
  };
}

describe("gateway v3 bridge routes", () => {
  beforeAll(() => {
    reseedV3Canonical();
    process.env.SAHARA_ADMIN_TOKEN = "gw-test-admin";
  });

  beforeEach(() => {
    clearTelephonyForTests();
  });

  it("start without callId creates call and returns FlowOutput", async () => {
    const res = await gatewayStart(
      new Request("http://localhost/api/v3/telephony/gateway/start", {
        method: "POST",
        headers: adminHeaders(),
        body: JSON.stringify({ elderId: DEMO_IDS.elder, carrier: "vobiz_stream" }),
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { callId: string; output: { say: { promptId: string }[] } };
    expect(body.callId).toBeTruthy();
    expect(body.output.say.some((s) => s.promptId === "v3.greet")).toBe(true);
    const events = readStore().callEvents ?? [];
    expect(events.some((e) => e.kind === "call.answered" && e.callId === body.callId)).toBe(true);
  });

  it("start with existing callId reuses store call", async () => {
    const placed = await startCall(DEMO_IDS.elder, "manual", "vobiz_stream");
    const res = await gatewayStart(
      new Request("http://localhost/api/v3/telephony/gateway/start", {
        method: "POST",
        headers: adminHeaders(),
        body: JSON.stringify({
          elderId: DEMO_IDS.elder,
          carrier: "vobiz_stream",
          callId: placed.callId,
        }),
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { callId: string };
    expect(body.callId).toBe(placed.callId);
  });

  it("input maps dtmf through stepFlow", async () => {
    const start = await gatewayStart(
      new Request("http://localhost/api/v3/telephony/gateway/start", {
        method: "POST",
        headers: adminHeaders(),
        body: JSON.stringify({ elderId: DEMO_IDS.elder, carrier: "fake" }),
      }),
    );
    const { callId } = (await start.json()) as { callId: string };
    const res = await gatewayInput(
      new Request("http://localhost", {
        method: "POST",
        headers: adminHeaders(),
        body: JSON.stringify({ carrier: "fake", input: { type: "dtmf", digit: KEYS.YES } }),
      }),
      { params: Promise.resolve({ callId }) },
    );
    expect(res.status).toBe(200);
    const out = (await res.json()) as { events: { kind: string }[] };
    expect(out.events.length).toBeGreaterThan(0);
  });
});