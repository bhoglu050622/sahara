import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";
import { resetStore } from "@/lib/server/store";

describe("/api/health deep checks", () => {
  it("returns suggested rung when deep=1", async () => {
    resetStore();
    const res = await GET(new Request("http://localhost/api/health?deep=1"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.suggestedRung).toBeGreaterThanOrEqual(0);
    expect(body.suggestedRung).toBeLessThanOrEqual(3);
    expect(Array.isArray(body.deepChecks)).toBe(true);
    expect(body.suggestedReason).toMatch(/./);
  });
});