import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A tiny cookie jar shared by the mocked next/headers, so routes can read what earlier routes set.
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

const { resetOtpStateForTests } = await import("@/lib/auth/otp");
const { readStore, clearStoreSlotsForTests } = await import("@/lib/server/store");
const { elderForUser } = await import("@/lib/server/elders");
const { currentUser } = await import("@/lib/auth/server-user");
const snap = await import("@/lib/auth/account-snapshot");
const { POST: signup } = await import("@/app/api/auth/signup/route");
const { POST: onboarding } = await import("@/app/api/onboarding/route");
const { POST: login } = await import("@/app/api/auth/login/route");
const { POST: logout } = await import("@/app/api/auth/logout/route");

const json = (body: object) => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json" },
});
const dirs: string[] = [];

async function otpFor(phone: string): Promise<string> {
  const { POST: sendOtp } = await import("@/app/api/auth/otp/send/route");
  const res = await sendOtp(new Request("http://x/api/auth/otp/send", json({ phone })));
  const data = (await res.json()) as { demoCode: string };
  return data.demoCode;
}

/** Simulates a different serverless instance: its own /tmp store and an empty module cache. */
function freshInstance() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-inst-"));
  dirs.push(dir);
  process.env.DATA_DIR = dir;
  clearStoreSlotsForTests();
}

async function signUpElder(phone: string) {
  const otp = await otpFor(phone);
  await signup(
    new Request(
      "http://x/api/auth/signup",
      json({
        name: "Kamla Devi",
        phone,
        otp,
        role: "elder",
        uiLocale: "en-IN",
      }),
    ),
  );
  const res = await onboarding(new Request("http://x/api/onboarding", json({ salutation: "Amma ji", familyName: "Neha" })));
  return (await res.json()) as { inviteCode: string; elder: { id: string } };
}

describe("account snapshot hydration across serverless instances", () => {
  const prev = process.env.DATA_DIR;
  beforeEach(() => {
    jar.clear();
    resetOtpStateForTests();
    freshInstance();
  });
  afterEach(() => {
    if (prev === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prev;
    for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
    clearStoreSlotsForTests();
  });

  it("derives the same 6-digit family code for an elder on every instance, never the demo code", () => {
    const a = snap.inviteCodeFor("elder-123");
    expect(a).toMatch(/^\d{6}$/);
    expect(snap.inviteCodeFor("elder-123")).toBe(a);
    expect(snap.inviteCodeFor("elder-456")).not.toBe(a);
    for (let i = 0; i < 200; i++) expect(snap.inviteCodeFor(`e${i}`)).not.toBe("482916");
  });

  it("a new elder stays signed in and onboarded on an instance that never saw the sign-up", async () => {
    const { inviteCode, elder } = await signUpElder("9811122233");
    expect(inviteCode).toBe(snap.inviteCodeFor(elder.id));

    freshInstance();
    expect(readStore().users.some((u) => u.phone === "+919811122233")).toBe(false);
    const user = await currentUser();
    expect(user?.name).toBe("Kamla Devi");
    expect(user?.onboardingComplete).toBe(true);
    const data = readStore();
    expect(elderForUser(data, user!)?.id).toBe(elder.id); // not the demo elder
    expect(data.invites.find((i) => i.elderId === elder.id)?.code).toBe(inviteCode);
  });

  it("hydrating twice does not rewrite the store", async () => {
    await signUpElder("9811122299");
    freshInstance();
    const token = jar.get("sahara_session")!;
    const payload = JSON.parse(Buffer.from(token.split(".")[0], "base64url").toString("utf8"));
    expect(snap.hydrateSnapshot(payload.acct)).toBe(true);
    expect(snap.hydrateSnapshot(payload.acct)).toBe(false);
  });

  it(
    "a family member links with a code from an elder who signed up on another instance in the same browser",
    async () => {
      const { inviteCode, elder } = await signUpElder("9811122244");
      await logout();
      freshInstance();
      await signup(
        new Request(
          "http://x/api/auth/signup",
          json({
            name: "Neha",
            phone: "9811122255",
            otp: await otpFor("9811122255"),
            role: "family",
          }),
        ),
      );
      const res = await onboarding(new Request("http://x/api/onboarding", json({ inviteCode })));
      expect(res.status).toBe(200);

      freshInstance(); // family dashboard served by yet another instance
      const fam = await currentUser();
      expect(fam?.role).toBe("family");
      expect(fam?.onboardingComplete).toBe(true);
      expect(elderForUser(readStore(), fam!)?.id).toBe(elder.id);
    },
    15_000,
  );

  it("the demo code 482916 still links to Papa ji", async () => {
    await signup(
      new Request(
        "http://x/api/auth/signup",
        json({
          name: "Arjun",
          phone: "9811122266",
          otp: await otpFor("9811122266"),
          role: "family",
        }),
      ),
    );
    const res = await onboarding(new Request("http://x/api/onboarding", json({ inviteCode: "482916" })));
    expect(res.status).toBe(200);
    const fam = await currentUser();
    expect(elderForUser(readStore(), fam!)?.salutation).toMatch(/Papa/);
  });

  it("an unknown code is still rejected", async () => {
    await signup(
      new Request(
        "http://x/api/auth/signup",
        json({
          name: "Arjun",
          phone: "9811122277",
          otp: await otpFor("9811122277"),
          role: "family",
        }),
      ),
    );
    const res = await onboarding(new Request("http://x/api/onboarding", json({ inviteCode: "000000" })));
    expect(res.status).toBe(400);
  });

  it("logging back in after logout works on an instance that never saw the account", async () => {
    await signUpElder("9811122288");
    await logout();
    freshInstance();
    const res = await login(
      new Request("http://x/api/auth/login", json({ phone: "98111 22288", otp: await otpFor("9811122288") })),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).redirect).toBe("/elder");
  });

  it("rejects a tampered accounts cookie and keeps it under the cookie size limit", () => {
    const big = Array.from({ length: 5 }, (_, i) => ({
      user: {
        id: `u${i}`,
        name: "x".repeat(600),
        phone: `+91981112230${i}`,
        role: "elder" as const,
        onboardingComplete: true,
        createdAt: "",
      },
    }));
    const token = snap.encodeAccounts(big);
    expect(token.length).toBeLessThan(4000);
    expect(snap.decodeAccounts(token).length).toBeGreaterThan(0);
    expect(snap.decodeAccounts(token.slice(0, -2) + "xx")).toEqual([]);
  });

  it("a forged session snapshot is ignored", async () => {
    jar.set("sahara_session", "eyJ1c2VySWQiOiJ4Iiwicm9sZSI6ImVsZGVyIn0.bad");
    expect(await currentUser()).toBeNull();
  });
});
