import { describe, expect, it } from "vitest";
import { assertSafeOutboundUrl } from "@/v4/server/ssrf";

const blocked = [
  "http://example.com",
  "https://localhost/foo",
  "https://127.0.0.1/",
  "https://10.0.0.1/",
  "https://192.168.1.1/",
  "https://169.254.169.254/latest/meta-data",
  "https://[::1]/",
];

describe("SSRF guard", () => {
  it.each(blocked)("rejects %s", (url) => {
    expect(() => assertSafeOutboundUrl(url)).toThrow();
  });

  it("allows public HTTPS hostnames", () => {
    const u = assertSafeOutboundUrl("https://api.example.com/v1/session");
    expect(u.hostname).toBe("api.example.com");
  });
});