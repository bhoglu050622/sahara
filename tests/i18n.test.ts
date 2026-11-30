import { describe, expect, it } from "vitest";
import {
  allMessageKeys,
  parseUiLocale,
  REGIONAL_LANGUAGES,
  speechLocaleForUi,
  t,
  uiLocaleToEngineLanguage,
  UI_LOCALE_COOKIE,
} from "@/lib/i18n";
import { en } from "@/lib/i18n/messages/en";
import { hi } from "@/lib/i18n/messages/hi";

describe("i18n dictionary", () => {
  it("has the same keys in Hindi and English", () => {
    const keys = allMessageKeys();
    for (const key of keys) {
      expect(hi[key], `missing hi: ${key}`).toBeDefined();
      expect(en[key], `missing en: ${key}`).toBeDefined();
      expect(hi[key].length).toBeGreaterThan(0);
      expect(en[key].length).toBeGreaterThan(0);
    }
    const hiKeys = Object.keys(hi).sort();
    const enKeys = Object.keys(en).sort();
    expect(hiKeys).toEqual(enKeys);
  });

  it("defaults to Hindi locale", () => {
    expect(parseUiLocale(undefined)).toBe("hi");
    expect(parseUiLocale("")).toBe("hi");
    expect(parseUiLocale("en")).toBe("en");
  });

  it("maps UI locale to voice engine and speech API", () => {
    expect(uiLocaleToEngineLanguage("hi")).toBe("hinglish");
    expect(uiLocaleToEngineLanguage("en")).toBe("english");
    expect(speechLocaleForUi("hi")).toBe("hi-IN");
    expect(speechLocaleForUi("en")).toBe("en-IN");
  });

  it("translates known keys in both locales", () => {
    expect(t("hi", "nav.login")).toContain("लॉग");
    expect(t("en", "nav.login")).toBe("Log in");
    expect(t("en", "lang.comingSoon")).toBe("Coming soon");
    expect(t("hi", "lang.comingSoon")).toContain("जल्द");
  });

  it("exposes regional coming-soon languages and cookie name", () => {
    expect(REGIONAL_LANGUAGES).toHaveLength(7);
    expect(UI_LOCALE_COOKIE).toBe("sahara_ui_locale");
  });
});
import { isTabActive } from "@/components/app-nav";

describe("navigation tabs", () => {
  it("only highlights the section root on its own page", () => {
    expect(isTabActive("/family", "/family", "/family")).toBe(true);
    expect(isTabActive("/family/whatsapp", "/family", "/family")).toBe(false);
    expect(isTabActive("/family/whatsapp", "/family/whatsapp", "/family")).toBe(true);
    expect(isTabActive("/family/settings/integrations", "/family/settings", "/family")).toBe(true);
    expect(isTabActive("/elder/session", "/elder", "/elder")).toBe(false);
  });
});
