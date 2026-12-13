import { afterEach, describe, expect, it, vi } from "vitest";
import { resetCallAttemptsForTests } from "@/lib/server/call-attempts";
import { resetSaharaEnvCache } from "@/lib/env";
import { placeVobizOutboundCall } from "@/lib/server/vobiz/client";
import { buildSeedData } from "@/lib/server/seed";
import { publicVobizStreamWssUrl, buildSignedVobizStreamQuery } from "@/lib/server/vobiz/stream-url";

describe("Vobiz place call guardrails", () => {
  const elder = buildSeedData().elders[0]!;

  afterEach(() => {
    vi.unstubAllEnvs();
    resetSaharaEnvCache();
    resetCallAttemptsForTests();
    vi.restoreAllMocks();
  });

  it("refuses non-allow-listed numbers before dialing in live mode", async () => {
    vi.stubEnv("SAHARA_MODE", "live");
    vi.stubEnv("SAHARA_ALLOWED_PHONES", "+919999999999");
    vi.stubEnv("GATEWAY_PUBLIC_WSS_URL", "wss://tunnel.example");
    vi.stubEnv("VOBIZ_AUTH_ID", "MA_test");
    vi.stubEnv("VOBIZ_AUTH_TOKEN", "token");
    vi.stubEnv("VOBIZ_FROM_NUMBER", "+911111111111");
    resetSaharaEnvCache();

    const r = await placeVobizOutboundCall(elder);
    expect(r.ok).toBe(false);
    if (r.ok) throw new Error("expected refusal");
    expect(r.refused).toBe(true);
    expect(r.detail).toMatch(/SAHARA_ALLOWED_PHONES/);
  });

  it("builds signed gateway WSS URLs", () => {
    const q = buildSignedVobizStreamQuery({ callId: "c1", elderId: "e1", attempt: 1 }, 3600, 1_700_000_000);
    expect(q.sig).toHaveLength(64);
    const url = publicVobizStreamWssUrl("wss://gw.example", q);
    expect(url).toContain("/vobiz?");
    expect(url).toContain("sig=");
  });

  it("never calls Vobiz HTTP without keys", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    vi.stubEnv("GATEWAY_PUBLIC_WSS_URL", "wss://tunnel.example");
    resetSaharaEnvCache();
    await placeVobizOutboundCall(elder);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});