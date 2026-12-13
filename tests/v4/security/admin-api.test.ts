import { describe, expect, it, beforeEach, vi } from "vitest";
import { POST as loginPost } from "@/app/api/admin/login/route";
import { GET as providersGet, PUT as providersPut } from "@/app/api/admin/providers/route";
import { DEV_ADMIN_PASSWORD } from "@/v4/server/admin-password";
import { CSRF_COOKIE, CSRF_HEADER, ADMIN_SESSION_COOKIE } from "@/v4/contracts";
import { parseAdminSession } from "@/v4/server/admin-auth";

const jar = new Map<string, string>();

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

describe("admin API authz", () => {
  beforeEach(() => {
    jar.clear();
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-admin-session-secret-32-chars!!");
    vi.stubEnv("ADMIN_MASTER_KEY", Buffer.alloc(32, 7).toString("base64"));
    delete process.env.ADMIN_PASSWORD_HASH;
  });

  it("returns 401 for unauthenticated provider list", async () => {
    const res = await providersGet(new Request("http://localhost/api/admin/providers"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(JSON.stringify(body)).not.toMatch(/apiKey|token|secret/i);
  });

  it("login + CSRF + no secret leakage on provider save", async () => {
    const loginRes = await loginPost(
      new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: DEV_ADMIN_PASSWORD }),
      }),
    );
    expect(loginRes.status).toBe(200);
    const loginBody = await loginRes.json();
    expect(loginBody.csrfToken).toBeTruthy();
    expect(jar.get(ADMIN_SESSION_COOKIE)).toBeTruthy();

    const listRes = await providersGet(new Request("http://localhost/api/admin/providers"));
    expect(listRes.status).toBe(200);
    const providers = await listRes.json();
    expect(JSON.stringify(providers)).not.toMatch(/sk-|Bearer|AIza/i);

    const badCsrf = await providersPut(
      new Request("http://localhost/api/admin/providers", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          origin: "http://evil.test",
          [CSRF_HEADER]: "wrong",
        },
        body: JSON.stringify({
          id: "sarvam",
          fields: { apiKey: "sk-test-abcdefghijklmnopqrstuvwxyz" },
        }),
      }),
    );
    expect(badCsrf.status).toBe(403);

    const good = await providersPut(
      new Request("http://localhost/api/admin/providers", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost",
          [CSRF_HEADER]: loginBody.csrfToken,
        },
        body: JSON.stringify({
          id: "sarvam",
          fields: { apiKey: "sk-test-abcdefghijklmnopqrstuvwxyz" },
        }),
      }),
    );
    expect(good.status).toBe(200);
    const saved = await good.json();
    expect(saved.configured).toBe(true);
    expect(saved.last4).toBe("wxyz");
    expect(JSON.stringify(saved)).not.toContain("sk-test");

    void parseAdminSession(jar.get(ADMIN_SESSION_COOKIE));
    void CSRF_COOKIE;
  });
});