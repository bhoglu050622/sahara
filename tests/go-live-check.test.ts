import { describe, expect, it } from "vitest";
import {
  checkBootGuardRejectsDefault,
  checkHealthPayload,
  checkHealthProvidersUseMockWhenKeysMissing,
  checkHttpSecurityHeaders,
  checkLiveEnvNames,
  LIVE_DEPLOY_ENV_NAMES,
} from "@/lib/go-live/checks";

describe("go-live checks", () => {
  it("lists live deploy env names without echoing values", () => {
    const checks = checkLiveEnvNames({ SAHARA_MODE: "demo", GEMINI_API_KEY: "secret-value" });
    const mode = checks.find((c) => c.id === "env_SAHARA_MODE");
    expect(mode?.detail).toBe("SAHARA_MODE: set");
    expect(mode?.detail).not.toContain("secret");
    expect(LIVE_DEPLOY_ENV_NAMES).toContain("SAHARA_ADMIN_TOKEN");
  });

  it("rejects live boot with default secret", () => {
    expect(checkBootGuardRejectsDefault().ok).toBe(true);
  });

  it("parses health payload", () => {
    const checks = checkHealthPayload({
      status: "ok",
      providers: [
        { kind: "telephony", provider: "mock", demo: true },
        { kind: "whatsapp", provider: "mock", demo: true },
      ],
    });
    expect(checks.every((c) => c.ok)).toBe(true);
  });

  it("expects mock providers in health when keys absent", () => {
    const checks = checkHealthProvidersUseMockWhenKeysMissing(
      {
        providers: [
          { kind: "telephony", provider: "mock", demo: true },
          { kind: "whatsapp", provider: "mock", demo: true },
        ],
      },
      {},
    );
    expect(checks.every((c) => c.ok)).toBe(true);
  });

  it("matches security header contract", () => {
    const h = new Headers();
    h.set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'");
    h.set("Strict-Transport-Security", "max-age=63072000");
    h.set("X-Frame-Options", "DENY");
    h.set("Referrer-Policy", "strict-origin-when-cross-origin");
    h.set("Permissions-Policy", "microphone=(self)");
    expect(checkHttpSecurityHeaders(h).ok).toBe(true);
  });
});