import { describe, expect, it } from "vitest";
import { SECURITY_HEADERS, gatewayConnectSources } from "@/lib/server/security-headers";

describe("CSP lets the browser call reach the voice gateway, and nothing else", () => {
  it("allows the local gateway by default", () => {
    const csp = SECURITY_HEADERS.find((h) => h.key === "Content-Security-Policy")!.value;
    expect(csp).toMatch(/connect-src 'self' ws:\/\/127\.0\.0\.1:8080 ws:\/\/localhost:8080/);
    expect(csp).not.toMatch(/connect-src[^;]*\*/);
  });
  it("adds only the origin of a configured public gateway", () => {
    expect(gatewayConnectSources({ GATEWAY_PUBLIC_WSS_URL: "wss://gw.example.in/browser?x=1" })).toContain(
      "wss://gw.example.in",
    );
    expect(gatewayConnectSources({ GATEWAY_PUBLIC_WSS_URL: "https://not-ws.example" })).toHaveLength(2);
  });
});
