import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { POST as loginPost } from "@/app/api/admin/login/route";
import { GET as sessionGet } from "@/app/api/admin/session/route";
import { POST as logoutPost } from "@/app/api/admin/logout/route";
import { GET as providersGet, PUT as providersPut, DELETE as providersDelete } from "@/app/api/admin/providers/route";
import { POST as providersTestPost } from "@/app/api/admin/providers/test/route";
import { GET as settingsGet, PUT as settingsPut } from "@/app/api/admin/settings/route";
import { POST as resetPost } from "@/app/api/admin/reset/route";
import { POST as eventsPost } from "@/app/api/v4/events/route";
import {
  DEV_ADMIN_PASSWORD,
  DEV_ADMIN_PASSWORD_HASH,
  encodeScryptPassword,
} from "@/v4/server/admin-password";
import { CSRF_COOKIE, CSRF_HEADER, ADMIN_SESSION_COOKIE } from "@/v4/contracts";
import { createSessionToken } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { encryptProviderConfig } from "@/v4/server/vault";
import { clearEvents, publishEvent, recentEvents } from "@/v4/runtime/bus";
import { resetAdminLocksForTests } from "@/v4/server/admin-ratelimit";

const jar = new Map<string, string>();
let dataDir = "";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const v = jar.get(name);
      return v ? { name, value: v } : undefined;
    },
    set: (a: string | { name: string; value: string }, b?: string) => {
      if (typeof a === "string") jar.set(a, b ?? "");
      else jar.set(a.name, a.value);
    },
    delete: (name: string) => jar.delete(name),
  }),
}));

const SECRET_PLAIN = "sk-test-abcdefghijklmnopqrstuvwxyz";

async function adminLogin(): Promise<{ csrfToken: string }> {
  const res = await loginPost(
    new Request("http://localhost/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.9" },
      body: JSON.stringify({ password: DEV_ADMIN_PASSWORD }),
    }),
  );
  expect(res.status).toBe(200);
  return res.json();
}

function cookieHeader(): string {
  const parts = [...jar.entries()].map(([k, v]) => `${k}=${v}`);
  return parts.join("; ");
}

describe("admin API hardening", () => {
  beforeEach(() => {
    jar.clear();
    resetAdminLocksForTests();
    clearEvents();
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-admin-session-secret-32-chars!!");
    vi.stubEnv("ADMIN_MASTER_KEY", Buffer.alloc(32, 9).toString("base64"));
    vi.stubEnv("SAHARA_SESSION_SECRET", "test-user-session-secret-32-chars-long!!");
    delete process.env.ADMIN_PASSWORD_HASH;
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-v4-sec-"));
    vi.stubEnv("DATA_DIR", dataDir);
  });

  afterEach(() => {
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  const protectedGets = [
    ["providers", () => providersGet(new Request("http://localhost/api/admin/providers"))],
    ["settings", () => settingsGet(new Request("http://localhost/api/admin/settings"))],
  ] as const;

  it.each(protectedGets)("GET /api/admin/%s returns 401 without session", async (_name, call) => {
    const res = await call();
    expect(res.status).toBe(401);
  });

  it("returns 403 for family session on admin providers", async () => {
    const family = createSessionToken("u-family", "family", true);
    jar.set(SESSION_COOKIE, family);
    const res = await providersGet(new Request("http://localhost/api/admin/providers"));
    expect(res.status).toBe(403);
  });

  it("returns 403 for clinician session on admin settings", async () => {
    const clin = createSessionToken("u-clin", "clinician", true);
    jar.set(SESSION_COOKIE, clin);
    const res = await settingsGet(new Request("http://localhost/api/admin/settings"));
    expect(res.status).toBe(403);
  });

  it("returns 429 after repeated failed logins", async () => {
    const ip = "203.0.113.44";
    for (let i = 0; i < 5; i++) {
      const res = await loginPost(
        new Request("http://localhost/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
          body: JSON.stringify({ password: "wrong-password" }),
        }),
      );
      expect(res.status).toBe(401);
    }
    const locked = await loginPost(
      new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
        body: JSON.stringify({ password: DEV_ADMIN_PASSWORD }),
      }),
    );
    expect(locked.status).toBe(429);
  });

  it("rejects provider PUT with bad Zod payload", async () => {
    const { csrfToken } = await adminLogin();
    const res = await providersPut(
      new Request("http://localhost/api/admin/providers", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost",
          cookie: cookieHeader(),
          [CSRF_HEADER]: csrfToken,
        },
        body: JSON.stringify({ id: "sarvam", fields: { apiKey: "short" } }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("rejects settings PUT with invalid phone numbers", async () => {
    const { csrfToken } = await adminLogin();
    const res = await settingsPut(
      new Request("http://localhost/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost",
          cookie: cookieHeader(),
          [CSRF_HEADER]: csrfToken,
        },
        body: JSON.stringify({ allowedPhones: ["not-e164"] }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("403 on mutation without CSRF and on foreign Origin", async () => {
    await adminLogin();
    const noCsrf = await providersPut(
      new Request("http://localhost/api/admin/providers", {
        method: "PUT",
        headers: { "Content-Type": "application/json", origin: "http://localhost", cookie: cookieHeader() },
        body: JSON.stringify({ id: "sarvam", fields: { apiKey: SECRET_PLAIN } }),
      }),
    );
    expect(noCsrf.status).toBe(403);

    const { csrfToken } = await adminLogin();
    const badOrigin = await providersPut(
      new Request("http://localhost/api/admin/providers", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          origin: "http://evil.example",
          cookie: cookieHeader(),
          [CSRF_HEADER]: csrfToken,
        },
        body: JSON.stringify({ id: "sarvam", fields: { apiKey: SECRET_PLAIN } }),
      }),
    );
    expect(badOrigin.status).toBe(403);
  });

  it("never leaks saved secret in provider GET/PUT/test or SSE buffer", async () => {
    const { csrfToken } = await adminLogin();
    const putRes = await providersPut(
      new Request("http://localhost/api/admin/providers", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost",
          cookie: cookieHeader(),
          [CSRF_HEADER]: csrfToken,
        },
        body: JSON.stringify({ id: "sarvam", fields: { apiKey: SECRET_PLAIN } }),
      }),
    );
    expect(putRes.status).toBe(200);
    const putBody = await putRes.json();
    expect(putBody.last4).toBe("wxyz");
    expect(JSON.stringify(putBody)).not.toContain(SECRET_PLAIN);

    const list = await providersGet(new Request("http://localhost/api/admin/providers", { headers: { cookie: cookieHeader() } }));
    expect(JSON.stringify(await list.json())).not.toContain(SECRET_PLAIN);

    const testRes = await providersTestPost(
      new Request("http://localhost/api/admin/providers/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost",
          cookie: cookieHeader(),
          [CSRF_HEADER]: csrfToken,
        },
        body: JSON.stringify({ id: "sarvam" }),
      }),
    );
    expect(JSON.stringify(await testRes.json())).not.toContain(SECRET_PLAIN);

    publishEvent({
      type: "provider.updated",
      source: "admin",
      elderId: "demo-elder",
      payload: { providerId: "sarvam" },
    });
    expect(JSON.stringify(recentEvents(10))).not.toContain(SECRET_PLAIN);
  });

  it("vault file on disk never contains plaintext api key", () => {
    encryptProviderConfig("sarvam", { apiKey: SECRET_PLAIN });
    const raw = fs.readFileSync(path.join(dataDir, "v4", "vault.json"), "utf8");
    expect(raw).not.toContain(SECRET_PLAIN);
    expect(raw).toContain("wxyz");
  });

  it("covers DELETE providers, logout, reset with auth", async () => {
    const { csrfToken } = await adminLogin();
    const del = await providersDelete(
      new Request("http://localhost/api/admin/providers?id=sarvam", {
        method: "DELETE",
        headers: { origin: "http://localhost", cookie: cookieHeader(), [CSRF_HEADER]: csrfToken },
      }),
    );
    expect(del.status).toBe(200);

    const reset = await resetPost(
      new Request("http://localhost/api/admin/reset", {
        method: "POST",
        headers: { origin: "http://localhost", cookie: cookieHeader(), [CSRF_HEADER]: csrfToken },
      }),
    );
    expect(reset.status).toBe(200);

    const out = await logoutPost(
      new Request("http://localhost/api/admin/logout", {
        method: "POST",
        headers: { origin: "http://localhost", cookie: cookieHeader(), [CSRF_HEADER]: csrfToken },
      }),
    );
    expect(out.status).toBe(200);
    expect(jar.has(ADMIN_SESSION_COOKIE)).toBe(false);
    void CSRF_COOKIE;
    void sessionGet;
  });

  it("rejects foreign origin on /api/v4/events", async () => {
    const res = await eventsPost(
      new Request("http://localhost/api/v4/events", {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: "http://evil.test" },
        body: JSON.stringify({
          type: "guardrail.audit",
          source: "system",
          elderId: "demo-elder",
          payload: {},
        }),
      }),
    );
    expect(res.status).toBe(403);
  });

  it("production refuses dev default password hash and live without master key", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ADMIN_PASSWORD_HASH", DEV_ADMIN_PASSWORD_HASH);
    const login = await loginPost(
      new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: DEV_ADMIN_PASSWORD }),
      }),
    );
    expect(login.status).toBe(503);

    jar.clear();
    const prodPass = "prod-only-password-123";
    vi.stubEnv("ADMIN_PASSWORD_HASH", encodeScryptPassword(prodPass, Buffer.from("prod-salt-fixed!!")));
    vi.stubEnv("ADMIN_SESSION_SECRET", "prod-admin-session-secret-32chars!");
    const ok = await loginPost(
      new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: prodPass }),
      }),
    );
    expect(ok.status).toBe(200);
    delete process.env.ADMIN_MASTER_KEY;
    const csrfToken = jar.get(CSRF_COOKIE) ?? "";
    const live = await settingsPut(
      new Request("http://localhost/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost",
          cookie: cookieHeader(),
          [CSRF_HEADER]: csrfToken,
        },
        body: JSON.stringify({ mode: "live" }),
      }),
    );
    expect(live.status).toBe(403);
  });
});