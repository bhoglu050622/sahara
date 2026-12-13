import { afterEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/auth/otp/send/route";
import { resetRateLimitsForTests } from "@/lib/server/ratelimit";
import { resetOtpStateForTests } from "@/lib/auth/otp";

const call = (phone: string) =>
  POST(new Request("http://x/api/auth/otp/send", { method: "POST", body: JSON.stringify({ phone }), headers: { "Content-Type": "application/json" } }));

describe("OTP send route", () => {
  afterEach(() => {
    resetRateLimitsForTests();
    resetOtpStateForTests();
  });
  it("rejects numbers that are not Indian mobiles", async () => {
    expect((await call("12345678")).status).toBe(422);
    expect((await call("5811122233")).status).toBe(422);
  });

  it("accepts a valid mobile and returns the sandbox code", async () => {
    const res = await call("98111 22233");
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.phone).toBe("+919811122233");
    expect(data.demoCode).toMatch(/^\d{6}$/);
  });

  it("returns 429 after repeated OTP sends for the same phone", async () => {
    const phone = "98111 33344";
    for (let i = 0; i < 3; i++) expect((await call(phone)).status).toBe(200);
    expect((await call(phone)).status).toBe(429);
  });
});
