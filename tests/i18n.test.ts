import { describe, expect, it } from "vitest";
import {
  allMessageKeys,
  MESSAGE_CATALOGS,
  parseUiLocale,
  REGIONAL_LANGUAGES,
  speechLocaleForUi,
  t,
  uiLocaleDir,
  uiLocaleHtmlLang,
  uiLocaleToEngineLanguage,
  UI_LOCALE_COOKIE,
  UI_LOCALES,
} from "@/lib/i18n";
import { en } from "@/lib/i18n/messages/en";
import { hi } from "@/lib/i18n/messages/hi";

describe("i18n dictionary", () => {
  it("has the same keys in Hindi and English catalogs", () => {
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

  it("has key parity across all 14 UI locale catalogs", () => {
    const keys = allMessageKeys();
    for (const locale of UI_LOCALES) {
      const table = MESSAGE_CATALOGS[locale];
      expect(Object.keys(table).sort()).toEqual(keys.sort());
      for (const key of keys) {
        expect(table[key]?.length, `${locale}:${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("defaults to Hindi locale and maps legacy en alias", () => {
    expect(parseUiLocale(undefined)).toBe("hi");
    expect(parseUiLocale("")).toBe("hi");
    expect(parseUiLocale("en")).toBe("en-IN");
    expect(parseUiLocale("en-IN")).toBe("en-IN");
    expect(parseUiLocale("pa")).toBe("pa");
    expect(parseUiLocale("nope")).toBe("hi");
  });

  it("maps UI locale to voice engine and speech API", () => {
    expect(uiLocaleToEngineLanguage("hi")).toBe("hinglish");
    expect(uiLocaleToEngineLanguage("en-IN")).toBe("english");
    expect(uiLocaleToEngineLanguage("pa")).toBe("punjabi_hindi");
    expect(speechLocaleForUi("hi")).toBe("hi-IN");
    expect(speechLocaleForUi("en-IN")).toBe("en-IN");
    expect(speechLocaleForUi("pa")).toBe("pa-IN");
  });

  it("translates with locale → hi → en-IN fallback", () => {
    expect(t("hi", "nav.login")).toContain("लॉग");
    expect(t("en-IN", "nav.login")).toBe("Log in");
    expect(t("bn", "nav.login")).toMatch(/লগ|লগইন/);
    expect(t("en-IN", "lang.comingSoon")).toBe("Coming soon");
  });

  it("sets Urdu document direction and BCP47 tags", () => {
    expect(uiLocaleDir("ur")).toBe("rtl");
    expect(uiLocaleDir("hi")).toBe("ltr");
    expect(uiLocaleHtmlLang("ur")).toBe("ur-IN");
    expect(uiLocaleHtmlLang("hi-Latn")).toBe("hi-Latn-IN");
  });

  it("exposes regional languages list and cookie name", () => {
    expect(REGIONAL_LANGUAGES.length).toBe(10);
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