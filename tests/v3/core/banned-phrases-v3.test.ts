import { describe, expect, it } from "vitest";

describe("banned phrase allowances (D8)", () => {
  it("allows physiotherapy but flags standalone therapy word", () => {
    expect(/physiotherapy/i.test("home physiotherapy plan")).toBe(true);
    expect(/\btherapy\b/i.test("physiotherapy")).toBe(false);
    expect(/\btherapy\b/i.test("voice therapy session")).toBe(true);
  });

  it("allows data-patient attribute pattern", () => {
    expect(/data-patient/.test('[data-patient="1"]')).toBe(true);
  });
});