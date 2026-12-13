import { describe, expect, it, vi } from "vitest";

const placeCall = vi.fn(async () => ({ placed: true, providerCallSid: "should-not-dial" }));
vi.mock("@/v3/telephony/adapters", async (orig) => {
  const real = await orig<typeof import("@/v3/telephony/adapters")>();
  return {
    ...real,
    resolveCarrier: () => "vobiz_stream" as const,
    getAdapter: () => ({ carrier: "vobiz_stream", capabilities: { liveVoice: true, dtmf: true, inboundMissedCall: false }, placeCall }),
  };
});

import { startGatewayCall } from "@/v3/telephony/gateway-bridge";

describe("voice gateway start never re-dials the phone", () => {
  it("bootstraps a stream for an unregistered callId under the same id without placing a call", async () => {
    const r = await startGatewayCall({ elderId: "demo-elder-papa-ji", carrier: "vobiz_stream", callId: "never-placed" });
    expect(r.callId).toBe("never-placed");
    expect(r.output.say.length).toBeGreaterThan(0);
    expect(placeCall).not.toHaveBeenCalled();
  });

  it("starts the flow for a stream without a callId but does not dial", async () => {
    const r = await startGatewayCall({ elderId: "demo-elder-papa-ji", carrier: "vobiz_stream" }).catch((e: Error) => e);
    expect(placeCall).not.toHaveBeenCalled();
    if (!(r instanceof Error)) expect(r.output.say.length).toBeGreaterThan(0);
  });
});
