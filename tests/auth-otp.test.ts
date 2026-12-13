import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_ELDER_PHONE, DEMO_OTP, SESSION_COOKIE } from "@/lib/auth/constants";
import { resetOtpStateForTests } from "@/lib/auth/otp";
import { resetSaharaEnvCache } from "@/lib/env";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (a: string | { name: string; value: string }, b?: string) => {
      if (typeof a === "string") jar.set(a, b ?? "");
      else jar.set(a.name, a.value);
    },
  }),
}));

const json = (body: object) => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json" },
});

const dirs: string[] = [];

function freshStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-otp-"));
  dirs.push(dir);
  process.env.DATA_DIR = dir;
  delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
}

describe("real OTP verification", () => {
  const prevMode = process.env.SAHARA_MODE;
  const prevDir = process.env.DATA_DIR;

  beforeEach(() => {
    jar.clear();
    resetOtpStateForTests();
    resetSaharaEnvCache();
    process.env.SAHARA_MODE = "demo";
    freshStore();
  });

  afterEach(() => {
    if (prevMode === undefined) delete process.env.SAHARA_MODE;
    else process.env.SAHARA_MODE = prevMode;
    if (prevDir === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prevDir;
    for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
  });

  async function sendCode(phone: string): Promise<string> {
    const { POST: send } = await import("@/app/api/auth/otp/send/route");
    const res = await send(new Request("http://x/api/auth/otp/send", json({ phone })));
    expect(res.status).toBe(200);
    const data = (await res.json()) as { demoCode?: string };
    expect(data.demoCode).toMatch(/^\d{6}$/);
    return data.demoCode!;
  }

  it("returns 401 for a wrong code and sets a session cookie for the right code", async () => {
    const signupPhone = "+919876543210";
    const code = await sendCode(signupPhone);
    const wrong = code === "000000" ? "000001" : "000000";

    const { POST: signup } = await import("@/app/api/auth/signup/route");
    const badSignup = await signup(
      new Request("http://x/api/auth/signup", json({ name: "Test", phone: signupPhone, otp: wrong, role: "elder" })),
    );
    expect(badSignup.status).toBe(401);

    const okSignup = await signup(
      new Request("http://x/api/auth/signup", json({ name: "Test", phone: signupPhone, otp: code, role: "elder" })),
    );
    expect(okSignup.status).toBe(200);
    expect(jar.has(SESSION_COOKIE)).toBe(true);

    const { POST: login } = await import("@/app/api/auth/login/route");
    const ok = await login(new Request("http://x/api/auth/login", json({ phone: DEMO_ELDER_PHONE, otp: DEMO_OTP, demo: true })));
    expect(ok.status).toBe(200);
  });

  it("locks out on the 4th wrong attempt with 429", async () => {
    const phone = "+919811122233";
    await sendCode(phone);
    const { POST: login } = await import("@/app/api/auth/login/route");

    for (let i = 1; i <= 3; i++) {
      const res = await login(new Request("http://x/api/auth/login", json({ phone, otp: "000000" })));
      expect(res.status, `attempt ${i}`).toBe(401);
    }
    const locked = await login(new Request("http://x/api/auth/login", json({ phone, otp: "000000" })));
    expect(locked.status).toBe(429);
  });

  it("rejects expired codes", async () => {
    vi.useFakeTimers();
    try {
      const phone = "+919822233344";
      const code = await sendCode(phone);
      vi.advanceTimersByTime(5 * 60_000 + 1);
      const { POST: login } = await import("@/app/api/auth/login/route");
      const res = await login(new Request("http://x/api/auth/login", json({ phone, otp: code })));
      expect(res.status).toBe(401);
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not accept any random 6 digits without a matching challenge (regression)", async () => {
    const { POST: login } = await import("@/app/api/auth/login/route");
    const res = await login(new Request("http://x/api/auth/login", json({ phone: "+919899988877", otp: "654321" })));
    expect(res.status).toBe(401);
  });

  it("allows demo phones to use 123456 only in demo mode without sending OTP first", async () => {
    const { POST: login } = await import("@/app/api/auth/login/route");
    const res = await login(new Request("http://x/api/auth/login", json({ phone: DEMO_ELDER_PHONE, otp: DEMO_OTP, demo: true })));
    expect(res.status).toBe(200);
  });
});