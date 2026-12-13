import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

describe("next.config routing", () => {
  it("serves React app at / (no static index rewrite)", async () => {
    const rewrites = await nextConfig.rewrites?.();
    expect(rewrites).toBeUndefined();
  });

  it("redirects legacy dashboard/setup paths to React routes", async () => {
    const redirects = await nextConfig.redirects?.();
    expect(redirects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "/dashboard", destination: "/family" }),
        expect.objectContaining({ source: "/setup", destination: "/onboarding" }),
        expect.objectContaining({ source: "/app", destination: "/app/video-call" }),
      ]),
    );
    expect(redirects?.some((r) => r.destination.includes(".html"))).toBe(false);
  });
});