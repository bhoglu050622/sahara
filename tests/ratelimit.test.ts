import { afterEach, describe, expect, it } from "vitest";
import { enforceRateLimit, resetRateLimitsForTests } from "@/lib/server/ratelimit";
import { SECURITY_HEADERS } from "@/lib/server/security-headers";

describe("rate limits", () => {
  afterEach(() => {
    resetRateLimitsForTests();
  });

  it("blocks the 4th OTP send for the same phone within 10 minutes", async () => {
    const phone = "phone-otp-test";
    for (let i = 0; i < 3; i++) {
      const r = await enforceRateLimit("otp-phone-10m", phone);
      expect(r.ok).toBe(true);
    }
    const blocked = await enforceRateLimit("otp-phone-10m", phone);
    expect(blocked.ok).toBe(false);
  });

  it("blocks the 6th call bucket hit per elder per hour", async () => {
    const elderId = "elder-rl";
    for (let i = 0; i < 5; i++) {
      expect((await enforceRateLimit("calls-elder-hour", elderId)).ok).toBe(true);
    }
    expect((await enforceRateLimit("calls-elder-hour", elderId)).ok).toBe(false);
  });
});

describe("security headers config", () => {
  it("includes CSP, HSTS, frame denial, referrer policy, and microphone policy", () => {
    const map = Object.fromEntries(SECURITY_HEADERS.map((h) => [h.key, h.value]));
    expect(map["Content-Security-Policy"]).toContain("default-src 'self'");
    expect(map["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(map["Strict-Transport-Security"]).toContain("max-age=");
    expect(map["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(map["Permissions-Policy"]).toContain("microphone=(self)");
    expect(map["Permissions-Policy"]).toContain("camera=(self)");
    expect(map["X-Frame-Options"]).toBe("DENY");
    expect(map["X-Content-Type-Options"]).toBe("nosniff");
    expect(map["Content-Security-Policy"]).toContain("'wasm-unsafe-eval'");
  });
});