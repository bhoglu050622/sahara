import { describe, expect, it, beforeEach, vi } from "vitest";
import { POST as loginPost } from "@/app/api/admin/login/route";

describe("admin login validation", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-admin-session-secret-32-chars!!");
  });

  it("rejects invalid JSON body with 400", async () => {
    const res = await loginPost(
      new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noPassword: true }),
      }),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(JSON.stringify(body)).not.toMatch(/password|hash|secret/i);
  });
});