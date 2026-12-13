import { describe, expect, it } from "vitest";
import { parseForcedDataState, resolveDataScreenPhase } from "@/lib/data-screen-state";

describe("parseForcedDataState", () => {
  it("accepts loading, empty, and error", () => {
    expect(parseForcedDataState("?state=loading")).toBe("loading");
    expect(parseForcedDataState("?state=empty")).toBe("empty");
    expect(parseForcedDataState("?state=error")).toBe("error");
  });

  it("ignores unknown values", () => {
    expect(parseForcedDataState("?state=ready")).toBeNull();
    expect(parseForcedDataState("")).toBeNull();
  });
});

describe("resolveDataScreenPhase", () => {
  it("forced query wins over live fetch state", () => {
    expect(
      resolveDataScreenPhase("empty", { loading: false, error: null, isEmpty: false }),
    ).toBe("empty");
    expect(
      resolveDataScreenPhase("loading", { loading: false, error: "x", isEmpty: true }),
    ).toBe("loading");
  });

  it("falls back to loading, error, empty, then ready", () => {
    const base = { loading: false, error: null, isEmpty: false };
    expect(resolveDataScreenPhase(null, { ...base, loading: true })).toBe("loading");
    expect(resolveDataScreenPhase(null, { ...base, error: "fail" })).toBe("error");
    expect(resolveDataScreenPhase(null, { ...base, isEmpty: true })).toBe("empty");
    expect(resolveDataScreenPhase(null, base)).toBe("ready");
  });
});