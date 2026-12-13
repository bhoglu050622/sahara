import { describe, expect, it } from "vitest";
import { defaultUiLocaleForPath, resolveServerUiLocale } from "@/lib/i18n/default-ui-locale";

describe("default UI locale by route", () => {
  it("defaults elder and legacy call paths to Hindi", () => {
    expect(defaultUiLocaleForPath("/elder")).toBe("hi");
    expect(defaultUiLocaleForPath("/elder/session")).toBe("hi");
    expect(defaultUiLocaleForPath("/call")).toBe("hi");
  });

  it("defaults marketing and family paths to en-IN", () => {
    expect(defaultUiLocaleForPath("/")).toBe("en-IN");
    expect(defaultUiLocaleForPath("/family")).toBe("en-IN");
    expect(defaultUiLocaleForPath("/demo")).toBe("en-IN");
    expect(defaultUiLocaleForPath("/safety")).toBe("en-IN");
    expect(defaultUiLocaleForPath("/login")).toBe("en-IN");
  });

  it("prefers cookie when set", () => {
    expect(resolveServerUiLocale("hi-Latn", "/")).toBe("hi-Latn");
    expect(resolveServerUiLocale(undefined, "/family")).toBe("en-IN");
    expect(resolveServerUiLocale(undefined, "/elder")).toBe("hi");
  });
});