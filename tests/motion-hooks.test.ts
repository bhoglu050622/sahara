import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { IN_VIEW_OBSERVER } from "@/lib/client/use-in-view";

describe("motion hooks (spec constants)", () => {
  it("use-in-view uses INTEGRATION.md observer thresholds", () => {
    expect(IN_VIEW_OBSERVER.threshold).toBe(0.35);
    expect(IN_VIEW_OBSERVER.rootMargin).toBe("0px 0px -10% 0px");
  });

  it("globals.css defines reveal and safety motion tokens", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain("--dur-reveal");
    expect(css).toContain("--dur-kenburns");
    expect(css).toContain("[data-safety=\"stop\"]");
    expect(css).toContain("[data-reveal-photo]");
  });
});