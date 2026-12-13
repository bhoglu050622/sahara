import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_SESSION_COOKIE } from "@/v4/contracts";
import { createAdminSessionToken } from "@/v4/server/admin-auth";
import { POST } from "@/app/api/v3/calls/start/route";
import { carrierNeedsAdminSession } from "@/v3/telephony/admin-gate";

const startCallMock = vi.fn();

vi.mock("@/v3/telephony/start", () => ({
  startCall: (...args: unknown[]) => startCallMock(...args),
}));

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

describe("POST /api/v3/calls/start admin gate", () => {
  beforeEach(() => {
    jar.clear();
    startCallMock.mockReset();
    startCallMock.mockResolvedValue({ callId: "c-1", carrier: "fake", placed: false });
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-admin-session-secret-32-chars!!");
    vi.stubEnv("SAHARA_TELEPHONY", "fake");
    delete process.env.SAHARA_MODE;
  });

  it("carrierNeedsAdminSession: simulated carriers never require admin", () => {
    expect(carrierNeedsAdminSession("fake")).toBe(false);
    expect(carrierNeedsAdminSession("browser")).toBe(false);
    expect(carrierNeedsAdminSession("vobiz_stream")).toBe(true);
    expect(carrierNeedsAdminSession("exotel_ivr")).toBe(true);
    expect(carrierNeedsAdminSession("auto")).toBe(false);
    expect(carrierNeedsAdminSession(undefined)).toBe(false);
  });

  it("returns 401 for live carrier without admin session", async () => {
    vi.stubEnv("SAHARA_TELEPHONY", "vobiz_stream");
    const res = await POST(
      new Request("http://localhost/api/v3/calls/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elderId: "papaji", carrier: "vobiz_stream" }),
      }),
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error?.code ?? body.code).toBe("unauthorized");
    expect(startCallMock).not.toHaveBeenCalled();
  });

  it("passes through to startCall when admin session is valid", async () => {
    vi.stubEnv("SAHARA_TELEPHONY", "vobiz_stream");
    jar.set(ADMIN_SESSION_COOKIE, createAdminSessionToken());
    const res = await POST(
      new Request("http://localhost/api/v3/calls/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elderId: "papaji", carrier: "vobiz_stream", reason: "manual" }),
      }),
    );
    expect(res.status).toBe(200);
    expect(startCallMock).toHaveBeenCalledWith("papaji", "manual", "vobiz_stream");
  });

  it("allows fake carrier without admin session", async () => {
    const res = await POST(
      new Request("http://localhost/api/v3/calls/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elderId: "papaji", carrier: "fake" }),
      }),
    );
    expect(res.status).toBe(200);
    expect(startCallMock).toHaveBeenCalledWith("papaji", "manual", "fake");
  });
});