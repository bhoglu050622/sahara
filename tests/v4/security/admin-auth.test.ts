import { describe, expect, it, beforeEach, vi } from "vitest";
import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import {
  createAdminSessionToken,
  parseAdminSession,
  verifyScryptPassword,
  verifyTotp,
} from "@/v4/server/admin-auth";
import { DEV_ADMIN_PASSWORD, DEV_ADMIN_PASSWORD_HASH } from "@/v4/server/admin-password";
import {
  adminLoginAllowed,
  recordAdminLoginFailure,
  resetAdminLocksForTests,
} from "@/v4/server/admin-ratelimit";
import { vaultEncryptDecryptRoundTrip } from "@/v4/server/vault";

describe("v4 admin security", () => {
  beforeEach(() => {
    resetAdminLocksForTests();
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-admin-session-secret-32-chars!!");
  });

  it("verifies dev password hash", () => {
    expect(verifyScryptPassword(DEV_ADMIN_PASSWORD, DEV_ADMIN_PASSWORD_HASH)).toBe(true);
    expect(verifyScryptPassword("wrong", DEV_ADMIN_PASSWORD_HASH)).toBe(false);
  });

  it("session expires on idle", async () => {
    vi.useFakeTimers();
    const token = createAdminSessionToken();
    expect(parseAdminSession(token)).not.toBeNull();
    vi.advanceTimersByTime(16 * 60_000);
    expect(parseAdminSession(token)).toBeNull();
    vi.useRealTimers();
  });

  it("progressive admin lockout after failures", () => {
    const ip = "203.0.113.1";
    for (let i = 0; i < 5; i++) recordAdminLoginFailure(ip, "admin");
    const locked = adminLoginAllowed(ip, "admin");
    expect(locked.ok).toBe(false);
  });

  it("aes-256-gcm round-trip and tamper detection", () => {
    const key = randomBytes(32);
    const cfg = { apiKey: "sk-test-abcdefghijklmnopqrst", agentId: "agent-1", endpoint: "https://example.com/v1" };
    const out = vaultEncryptDecryptRoundTrip("muse", cfg, key);
    expect(out.apiKey.endsWith("qrst")).toBe(true);

    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from("muse"));
    const ct = Buffer.concat([cipher.update(JSON.stringify(cfg), "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    tag[0] = tag[0]! ^ 0xff;

    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAAD(Buffer.from("muse"));
    decipher.setAuthTag(tag);
    expect(() => {
      Buffer.concat([decipher.update(ct), decipher.final()]);
    }).toThrow();
  });

  it("totp skipped when secret unset", () => {
    expect(verifyTotp("000000", undefined)).toBe(true);
  });
});