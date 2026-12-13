import { afterEach, describe, expect, it, vi } from "vitest";
import { resetSaharaEnvCache } from "@/lib/env";
import { DEMO_ELDER_PHONE } from "@/lib/auth/constants";
import { buildSeedData } from "@/lib/server/seed";
import { placeExotelIvrOutboundCall } from "@/lib/server/exotel/client";

describe("placeExotelIvrOutboundCall", () => {
  const elder = buildSeedData().elders[0]!;

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.SAHARA_VOBIZ_FINALE_GO;
    delete process.env.SAHARA_MODE;
    delete process.env.EXOTEL_SID;
    delete process.env.SAHARA_ALLOWED_PHONES;
    resetSaharaEnvCache();
  });

  it("simulates outbound when EXOTEL_* keys are missing (no fetch)", async () => {
    process.env.SAHARA_MODE = "live";
    process.env.SAHARA_ALLOWED_PHONES = DEMO_ELDER_PHONE;
    resetSaharaEnvCache();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await placeExotelIvrOutboundCall(elder, "sess-1");
    expect(res.ok).toBe(true);
    expect(res.placed).toBe(true);
    expect(res.detail).toMatch(/Keypad call/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses when Vobiz finale is GO", async () => {
    process.env.SAHARA_VOBIZ_FINALE_GO = "go";
    const res = await placeExotelIvrOutboundCall(elder);
    expect(res.placed).toBe(false);
    expect(res.detail).toMatch(/skipped/i);
  });
});