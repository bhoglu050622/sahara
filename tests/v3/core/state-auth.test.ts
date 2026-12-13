import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";

describe("middleware v3", () => {
  it("allows static marketing html without session", async () => {
    const res = await middleware(new NextRequest(new URL("http://localhost/index.html")));
    expect(res.status).not.toBe(307);
    expect(res.status).not.toBe(401);
  });

  it("blocks /api/v3/state without session", async () => {
    const res = await middleware(new NextRequest(new URL("http://localhost/api/v3/state")));
    expect(res.status).toBe(401);
  });
});