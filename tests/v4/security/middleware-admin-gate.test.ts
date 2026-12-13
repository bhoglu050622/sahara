import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import { ADMIN_SESSION_COOKIE } from "@/v4/contracts";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { createAdminSessionToken } from "@/v4/server/admin-auth";
import { createSessionToken } from "@/lib/auth/session";

describe("middleware admin API edge gate", () => {
  it("returns 401 for /api/admin/providers without sahara_admin cookie", async () => {
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-admin-session-secret-32-chars!!");
    const res = await middleware(new NextRequest(new URL("http://localhost/api/admin/providers")));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error?.code).toBe("unauthorized");
  });

  it("allows GET /api/admin/session without admin cookie", async () => {
    const res = await middleware(new NextRequest(new URL("http://localhost/api/admin/session")));
    expect(res.status).not.toBe(401);
  });

  it("returns 403 for family session on protected admin API", async () => {
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-admin-session-secret-32-chars!!");
    vi.stubEnv("SAHARA_SESSION_SECRET", "test-user-session-secret-32-chars-long!!");
    const family = createSessionToken("demo-user-family", "family", true);
    const res = await middleware(
      new NextRequest(new URL("http://localhost/api/admin/providers"), {
        headers: { cookie: `${SESSION_COOKIE}=${family}` },
      }),
    );
    expect(res.status).toBe(403);
  });

  it("passes through with valid admin cookie", async () => {
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-admin-session-secret-32-chars!!");
    const admin = createAdminSessionToken();
    const res = await middleware(
      new NextRequest(new URL("http://localhost/api/admin/providers"), {
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=${admin}` },
      }),
    );
    expect(res.status).not.toBe(401);
    expect(res.status).not.toBe(403);
  });

  it("serves /v4-media without redirect", async () => {
    const res = await middleware(new NextRequest(new URL("http://localhost/v4-media/hero-papaji-veranda.png")));
    expect(res.status).not.toBe(307);
    expect(res.status).not.toBe(302);
  });
});