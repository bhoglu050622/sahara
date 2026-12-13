import { beforeEach, describe, expect, it, vi } from "vitest";
import { adminSessionCookieOptions } from "@/lib/auth/admin-session-cookie";
import { cookieSecure } from "@/lib/auth/cookie-secure";
import { sessionCookieOptions } from "@/lib/auth/session";
import { sbxCookieOptions } from "@/lib/server/store-context";

describe("cookie Secure flag", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  it("cookieSecure: production default on", () => {
    vi.stubEnv("NODE_ENV", "production");
    delete process.env.SAHARA_COOKIE_SECURE;
    expect(cookieSecure()).toBe(true);
  });

  it("cookieSecure: SAHARA_COOKIE_SECURE=true forces on in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("SAHARA_COOKIE_SECURE", "true");
    expect(cookieSecure()).toBe(true);
  });

  it("cookieSecure: SAHARA_COOKIE_SECURE=false forces off", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SAHARA_COOKIE_SECURE", "false");
    expect(cookieSecure()).toBe(false);
  });

  it("session, sandbox, and admin cookie options use cookieSecure", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("SAHARA_COOKIE_SECURE", "true");
    expect(sessionCookieOptions().secure).toBe(true);
    expect(sbxCookieOptions().secure).toBe(true);
    expect(adminSessionCookieOptions().secure).toBe(true);
  });
});