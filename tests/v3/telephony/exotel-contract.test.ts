import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { reseedV3Canonical } from "@/v3/core/seed-v3";
import { DEMO_IDS } from "@/lib/auth/constants";
import { clearTelephonyForTests, bindCallSid, saveFlowState } from "@/v3/telephony/persist";
import { trimExotelDigits } from "@/v3/telephony/exotel-util";
import { GET as gatherGET } from "@/app/api/v3/telephony/exotel/gather/route";
import { GET as passthruGET } from "@/app/api/v3/telephony/exotel/passthru/route";
import { startFlow } from "@/v3/domain/flow";
import { stubPlanForElder } from "@/v3/domain/plan";
import { KEYS } from "@/v3/contracts";

describe("Exotel v3 contract", () => {
  beforeAll(() => {
    reseedV3Canonical();
    process.env.SAHARA_WEB_URL = "http://127.0.0.1:3102";
  });

  beforeEach(() => {
    clearTelephonyForTests();
  });

  it("Gather returns documented JSON shape with absolute audio_url", async () => {
    const callId = "ex-gather-1";
    bindCallSid("SID-G1", callId);
    const plan = stubPlanForElder(DEMO_IDS.elder, "2026-12-11");
    saveFlowState(callId, startFlow(plan, callId).next);
    const res = await gatherGET(
      new Request("http://localhost/api/v3/telephony/exotel/gather?step=consent&CallSid=SID-G1"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.gather_prompt?.audio_url).toMatch(/^http:\/\/127\.0\.0\.1:3102\/clips\//);
    expect(body.max_input_digits).toBe(1);
    expect(body.finish_on_key).toBe("#");
    expect(body.input_timeout).toBe(6);
    expect(body.repeat_menu).toBe(1);
  });

  it("Passthru returns only 200 or 302", async () => {
    const res = await passthruGET(
      new Request(
        `http://localhost/api/v3/telephony/exotel/passthru?step=consent&CallSid=SID-P1&digits=${encodeURIComponent('"9"')}`,
      ),
    );
    expect([200, 302]).toContain(res.status);
  });

  it("trims quoted digits from Exotel", () => {
    expect(trimExotelDigits('"9"')).toBe("9");
    expect(trimExotelDigits("'1'")).toBe("1");
  });

  it("digit 9 returns 302 in under 300 ms", async () => {
    bindCallSid("SID-STOP", "ex-stop-1");
    saveFlowState("ex-stop-1", startFlow(stubPlanForElder(DEMO_IDS.elder, "2026-12-11"), "ex-stop-1").next);
    const t0 = performance.now();
    const res = await passthruGET(
      new Request(
        `http://localhost/api/v3/telephony/exotel/passthru?step=x&CallSid=SID-STOP&digits=9`,
      ),
    );
    const ms = performance.now() - t0;
    expect(res.status).toBe(302);
    expect(ms).toBeLessThan(300);
  });

  it("CallSid state survives store re-read", async () => {
    const plan = stubPlanForElder(DEMO_IDS.elder, "2026-12-11");
    const st = startFlow(plan, "persist-1").next;
    saveFlowState("persist-1", st);
    bindCallSid("SID-PERSIST", "persist-1");
    const res = await passthruGET(
      new Request(
        `http://localhost/api/v3/telephony/exotel/passthru?step=x&CallSid=SID-PERSIST&digits=${KEYS.YES}`,
      ),
    );
    expect(res.status).toBe(200);
    const res2 = await passthruGET(
      new Request(
        `http://localhost/api/v3/telephony/exotel/passthru?step=x&CallSid=SID-PERSIST&digits=9`,
      ),
    );
    expect(res2.status).toBe(302);
  });
});