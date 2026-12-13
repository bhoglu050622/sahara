import { afterEach, describe, expect, it } from "vitest";
import { resetRateLimitsForTests } from "@/lib/server/ratelimit";
import { POST } from "@/app/api/v4/video/session/route";

afterEach(() => {
  resetRateLimitsForTests();
});

describe("POST /api/v4/video/session", () => {
  it("rejects invalid body", async () => {
    const req = new Request("http://127.0.0.1/api/v4/video/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: "fr" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns demo session for valid request", async () => {
    const req = new Request("http://127.0.0.1/api/v4/video/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: "hi" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { mode: string; sessionId: string };
    expect(json.mode).toBe("demo");
    expect(json.sessionId).toMatch(/[0-9a-f-]{36}/i);
    expect(JSON.stringify(json)).not.toMatch(/MUSE_API_KEY|apiKey/i);
  });
});