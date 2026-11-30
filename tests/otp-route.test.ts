import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/auth/otp/send/route";

const call = (phone: string) =>
  POST(new Request("http://x/api/auth/otp/send", { method: "POST", body: JSON.stringify({ phone }), headers: { "Content-Type": "application/json" } }));

describe("OTP send route", () => {
  it("rejects numbers that are not Indian mobiles", async () => {
    expect((await call("12345678")).status).toBe(422);
    expect((await call("5811122233")).status).toBe(422);
  });

  it("accepts a valid mobile and returns the sandbox code", async () => {
    const res = await call("98111 22233");
    expect(res.status).toBe(200);
    expect((await res.json()).phone).toBe("+919811122233");
  });
});
