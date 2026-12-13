import { describe, expect, it } from "vitest";
import { verifyOtp, normalizePhone, issueOtp, resetOtpStateForTests } from "@/lib/auth/otp";
import { createSessionToken, parseSessionToken } from "@/lib/auth/session";
import { buildSeedData } from "@/lib/server/seed";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE, DEMO_OTP } from "@/lib/auth/constants";

describe("mock auth", () => {
  it("normalizes Indian phones", () => {
    expect(normalizePhone("9876543210")).toBe("+919876543210");
  });

  it("normalizes a leading 0 or spaces the same way as the OTP screen", () => {
    expect(normalizePhone("09811122233")).toBe("+919811122233");
    expect(normalizePhone("98111 22233")).toBe("+919811122233");
    expect(normalizePhone("+91-98111-22233")).toBe("+919811122233");
  });

  it("accepts demo OTP for demo phones only after issue or fixed demo bypass", async () => {
    resetOtpStateForTests();
    await issueOtp(DEMO_ELDER_PHONE);
    expect((await verifyOtp(DEMO_ELDER_PHONE, DEMO_OTP)).ok).toBe(true);
    expect((await verifyOtp(DEMO_ELDER_PHONE, "999999")).ok).toBe(false);
  });

  it("rejects wrong codes for non-demo numbers", async () => {
    resetOtpStateForTests();
    const phone = "+919811199988";
    const issued = await issueOtp(phone);
    expect(issued.demoCode).toBeDefined();
    expect((await verifyOtp(phone, issued.demoCode!)).ok).toBe(true);
    await issueOtp(phone);
    expect((await verifyOtp(phone, "999999")).ok).toBe(false);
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