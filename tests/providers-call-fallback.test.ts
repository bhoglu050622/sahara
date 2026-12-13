import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/lib/server/seed";

const placeVobizMock = vi.fn();
const postFormMock = vi.fn();

vi.mock("@/lib/server/vobiz/client", () => ({
  placeVobizOutboundCall: (...args: unknown[]) => placeVobizMock(...args),
  vobizConfigured: () => true,
}));

vi.mock("@/v4/server/allowlist", () => ({
  assertPhoneAllowed: () => {},
}));

describe("startCallWithFallback", () => {
  const elder = buildSeedData().elders[0];

  beforeEach(() => {
    placeVobizMock.mockReset();
    postFormMock.mockReset();
    process.env.VOBIZ_AUTH_ID = "aid";
    process.env.VOBIZ_AUTH_TOKEN = "tok";
    process.env.VOBIZ_FROM_NUMBER = "+911234567890";
    process.env.SAHARA_VOBIZ_FINALE_GO = "1";
    delete process.env.TWILIO_ACCOUNT_SID;
    delete process.env.TWILIO_AUTH_TOKEN;
    delete process.env.TWILIO_CALL_FROM;
  });

  afterEach(() => {
    delete process.env.VOBIZ_AUTH_ID;
    delete process.env.VOBIZ_AUTH_TOKEN;
    delete process.env.VOBIZ_FROM_NUMBER;
    delete process.env.SAHARA_VOBIZ_FINALE_GO;
    delete process.env.TWILIO_ACCOUNT_SID;
    delete process.env.TWILIO_AUTH_TOKEN;
    delete process.env.TWILIO_CALL_FROM;
    vi.resetModules();
  });

  it("falls back to Twilio when Vobiz initiation fails and Twilio call env is set", async () => {
    placeVobizMock.mockResolvedValue({
      ok: false,
      refused: false,
      detail: "Vobiz refused the call (500).",
      detailHi: "Vobiz ने कॉल मना कर दी (500)।",
    });
    process.env.TWILIO_ACCOUNT_SID = "ACtest";
    process.env.TWILIO_AUTH_TOKEN = "auth";
    process.env.TWILIO_CALL_FROM = "+15550001111";

    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).includes("twilio.com")) {
        return new Response(JSON.stringify({ sid: "CA-fake" }), { status: 201 });
      }
      return originalFetch(url, init);
    }) as typeof fetch;

    const { startCallWithFallback } = await import("@/lib/server/providers");
    const result = await startCallWithFallback(elder, "sess-1");
    expect(result.provider).toBe("twilio");
    expect(result.placed).toBe(true);
    expect(placeVobizMock).toHaveBeenCalledOnce();
    expect(globalThis.fetch).toHaveBeenCalled();
    const twilioCall = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.find((c) =>
      String(c[0]).includes("twilio.com"),
    );
    expect(twilioCall).toBeDefined();
    const form = twilioCall?.[1]?.body as string;
    expect(form).toContain("Twiml=");
    globalThis.fetch = originalFetch;
  });

  it("keeps Vobiz success without touching Twilio", async () => {
    placeVobizMock.mockResolvedValue({
      ok: true,
      detail: "Live call",
      detailHi: "लाइव",
    });
    process.env.TWILIO_ACCOUNT_SID = "ACtest";
    process.env.TWILIO_AUTH_TOKEN = "auth";
    process.env.TWILIO_CALL_FROM = "+15550001111";
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const { startCallWithFallback } = await import("@/lib/server/providers");
    const result = await startCallWithFallback(elder);
    expect(result.provider).toBe("vobiz");
    expect(result.placed).toBe(true);
    const twilioHits = fetchSpy.mock.calls.filter((c) => String(c[0]).includes("twilio.com"));
    expect(twilioHits.length).toBe(0);
    fetchSpy.mockRestore();
  });
});