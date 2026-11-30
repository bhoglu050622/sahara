import { describe, expect, it } from "vitest";
import { verifyMockOtp, normalizePhone, sendMockOtp } from "@/lib/auth/otp";
import { createSessionToken, parseSessionToken } from "@/lib/auth/session";
import { buildSeedData } from "@/lib/server/seed";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE } from "@/lib/auth/constants";

describe("mock auth", () => {
  it("normalizes Indian phones", () => {
    expect(normalizePhone("9876543210")).toBe("+919876543210");
  });

  it("accepts sandbox OTP", () => {
    sendMockOtp(DEMO_ELDER_PHONE);
    expect(verifyMockOtp(DEMO_ELDER_PHONE, "123456")).toBe(true);
    expect(verifyMockOtp(DEMO_ELDER_PHONE, "999999")).toBe(true);
  });

  it("round-trips session token", () => {
    const token = createSessionToken("u1", "elder", true);
    expect(parseSessionToken(token)?.userId).toBe("u1");
  });

  it("seeds demo elder and family users", () => {
    const data = buildSeedData();
    expect(data.users.some((u) => u.phone === DEMO_ELDER_PHONE && u.role === "elder")).toBe(true);
    expect(data.users.some((u) => u.phone === DEMO_FAMILY_PHONE && u.role === "family")).toBe(true);
  });
});