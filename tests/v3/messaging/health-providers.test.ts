import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GET } from "@/app/api/v3/health/route";

describe("v3 health providers", () => {
  beforeEach(() => {
    delete process.env.WISPR_API_KEY;
  });

  afterEach(() => {
    delete process.env.WISPR_API_KEY;
  });

  it("exposes wispr configured/stub without secret values", async () => {
    const res = await GET();
    const body = await res.json();
    expect(body.providers.wispr).toEqual({ configured: false, stub: true });
    const blob = JSON.stringify(body);
    expect(blob).not.toMatch(/WISPR_API|Bearer\s+[A-Za-z0-9]/);
    expect(blob).not.toContain("sk-");
  });

  it("marks wispr configured when key present", async () => {
    process.env.WISPR_API_KEY = "test-wispr-key";
    const res = await GET();
    const body = await res.json();
    expect(body.providers.wispr).toEqual({ configured: true, stub: false });
    expect(JSON.stringify(body)).not.toContain("test-wispr-key");
  });
});