import { describe, expect, it } from "vitest";
import { probeGatewayHttp } from "@/lib/demo/gateway-probe";

describe("probeGatewayHttp", () => {
  it("reports unreachable when URL is invalid", async () => {
    const r = await probeGatewayHttp("http://127.0.0.1:1", 500);
    expect(r.ok).toBe(false);
    expect(r.detail).toMatch(/unreachable|fetch failed/i);
  });
});