import { describe, expect, it } from "vitest";
import { LANGUAGE_SWITCHER_TEST_ID } from "@/components/language-switcher";
import { UI_LOCALE_OPTIONS, uiStatusTagKey } from "@/lib/i18n";

describe("LanguageSwitcher", () => {
  it("exposes a single header test id for e2e", () => {
    expect(LANGUAGE_SWITCHER_TEST_ID).toBe("language-switcher");
  });

  it("maps registry locales to live vs beta tags (hi, pa, en-IN live)", () => {
    expect(uiStatusTagKey("hi")).toBe("lang.status.live");
    expect(uiStatusTagKey("pa")).toBe("lang.status.live");
    expect(uiStatusTagKey("en-IN")).toBe("lang.status.live");

    for (const opt of UI_LOCALE_OPTIONS) {
      if (opt.id === "hi" || opt.id === "pa" || opt.id === "en-IN") continue;
      expect(uiStatusTagKey(opt.id), opt.id).toBe("lang.status.beta");
    }
  });
});