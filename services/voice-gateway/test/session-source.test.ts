import { describe, expect, it } from "vitest";
import { sessionSourceForCarrier } from "../src/session-source";

describe("sessionSourceForCarrier (P0-5)", () => {
  it.each([
    ["browser", "browser"],
    ["fake", "phone"],
    ["vobiz", "phone"],
    ["exotel", "phone"],
  ] as const)("maps %s → %s", (carrier, source) => {
    expect(sessionSourceForCarrier(carrier)).toBe(source);
  });
});