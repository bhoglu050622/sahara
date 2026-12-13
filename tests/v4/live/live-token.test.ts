import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/v4/runtime/providers", () => ({
  getProviderConfig: vi.fn(async () => ({ apiKey: "test-key-123456" })),
  reserveSpend: vi.fn(async () => true),
}));
vi.mock("@/v4/server/settings", () => ({ readSettings: () => ({ killSwitches: { video: false } }) }));

import { mintLiveToken } from "@/v4/live/server-token";

afterEach(() => {
  delete process.env.SAHARA_LIVE;
});

describe("POST /api/v4/live/token (mintLiveToken)", () => {
  it("mints a locked single-use token and never returns the API key", async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.uses).toBe(1);
      expect(body.bidiGenerateContentSetup.model).toBe("models/gemini-4-live");
      return new Response(JSON.stringify({ name: "auth_tokens/xyz" }), { status: 200 });
    });
    const r = await mintLiveToken(undefined, fetchImpl as unknown as typeof fetch);
    expect(r).toMatchObject({ available: true, token: "auth_tokens/xyz", model: "gemini-4-live" });
    expect(JSON.stringify(r)).not.toContain("test-key-123456");
  });
  it("honours the backup model", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ name: "auth_tokens/b" }), { status: 200 }));
    const r = await mintLiveToken("gemini-3.8-live", fetchImpl as unknown as typeof fetch);
    expect(r).toMatchObject({ available: true, model: "gemini-3.8-live" });
  });
  it("respects SAHARA_LIVE=off", async () => {
    process.env.SAHARA_LIVE = "off";
    const r = await mintLiveToken(undefined, vi.fn() as unknown as typeof fetch);
    expect(r).toMatchObject({ available: false, reason: "kill_switch" });
  });
  it("reports provider errors without leaking", async () => {
    const r = await mintLiveToken(undefined, (async () => new Response("nope", { status: 500 })) as unknown as typeof fetch);
    expect(r).toMatchObject({ available: false, reason: "provider_error" });
  });
});
