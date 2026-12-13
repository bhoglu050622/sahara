import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { readStore, updateStore } from "@/lib/server/store";
import { createSessionToken } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/constants";

const signedIn = vi.hoisted(() => ({ id: "", role: "elder" as "elder" | "family" }));
const jar = vi.hoisted(() => new Map<string, string>());

vi.mock("next/headers", () => ({
  cookies: async () => ({
    set: (a: string | { name: string; value: string }, b?: string) => {
      if (typeof a === "string") jar.set(a, b ?? "");
      else jar.set(a.name, a.value);
    },
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
  }),
}));

const { POST } = await import("@/app/api/onboarding/route");
const post = (body: object) =>
  POST(new Request("http://x/api/onboarding", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }));

describe("onboarding route", () => {
  const tmp = path.join(os.tmpdir(), `sahara-onb-${process.pid}`);
  const prev = process.env.DATA_DIR;

  beforeEach(() => {
    jar.clear();
    process.env.DATA_DIR = tmp;
    fs.mkdirSync(tmp, { recursive: true });
    fs.writeFileSync(path.join(tmp, "sahara.json"), JSON.stringify(buildSeedData()));
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
    updateStore((data) => {
      const now = new Date().toISOString();
      data.users.push({ id: "u-kamla", name: "Kamla Devi", phone: "+919811122233", role: "elder", onboardingComplete: false, createdAt: now });
      data.users.push({ id: "u-neha", name: "Neha", phone: "+919811122244", role: "family", onboardingComplete: false, createdAt: now });
    });
  });

  afterEach(() => {
    // Assigning undefined would store the string "undefined", so delete instead.
    if (prev === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prev;
    fs.rmSync(tmp, { recursive: true, force: true });
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
  });

  it("keeps the sign-up phone when the form leaves phone empty", async () => {
    signedIn.id = "u-kamla";
    signedIn.role = "elder";
    jar.set(SESSION_COOKIE, createSessionToken("u-kamla", "elder", false));
    const res = await post({ name: "Kamla Devi", salutation: "Amma", phone: "", callTime: "07:30" });
    expect(res.status).toBe(200);
    const elder = readStore().elders.find((e) => e.id === readStore().users.find((u) => u.id === "u-kamla")?.elderId);
    expect(elder?.phone).toBe("+919811122233");
    expect(elder?.familyName).toBe("Family");
  });

  it("fills the placeholder family contact when a family member links", async () => {
    signedIn.id = "u-kamla";
    jar.set(SESSION_COOKIE, createSessionToken("u-kamla", "elder", false));
    await post({ name: "Kamla Devi", phone: "" });
    const data = readStore();
    const elderId = data.users.find((u) => u.id === "u-kamla")?.elderId;
    const code = data.invites?.find((i) => i.elderId === elderId)?.code;
    expect(code).toMatch(/^\d{6}$/);

    signedIn.id = "u-neha";
    jar.set(SESSION_COOKIE, createSessionToken("u-neha", "family", false));
    const res = await post({ inviteCode: code });
    expect(res.status).toBe(200);
    const elder = readStore().elders.find((e) => e.id === elderId);
    expect(elder?.familyName).toBe("Neha");
    expect(elder?.familyWhatsapp).toBe("+919811122244");
  });
});
