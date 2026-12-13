import { describe, expect, it } from "vitest";
import { isDebug } from "@/lib/debug";

describe("isDebug", () => {
  it("is false without debug param", () => {
    expect(isDebug(new URLSearchParams())).toBe(false);
    expect(isDebug(new URLSearchParams("foo=1"))).toBe(false);
  });

  it("is true for debug=1 and debug=true", () => {
    expect(isDebug(new URLSearchParams("debug=1"))).toBe(true);
    expect(isDebug(new URLSearchParams("debug=true"))).toBe(true);
  });

  it("is false for other debug values", () => {
    expect(isDebug(new URLSearchParams("debug=0"))).toBe(false);
    expect(isDebug(new URLSearchParams("debug=yes"))).toBe(false);
  });
});