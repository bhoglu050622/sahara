import { describe, expect, it } from "vitest";
import { runScript, type EngineConfig } from "@/lib/conversation/engine";
import {
  canSelectCallLocale,
  loadPromptPack,
  masterPromptIds,
  t,
  LOCALES,
} from "@/lib/content";
import { forbiddenScriptMix } from "@/lib/content/script-purity";

const knee: EngineConfig = {
  salutation: "Papa ji",
  condition: "knee_pain",
  language: "hindi",
  locale: "hi",
  callTime: "07:30",
  quick: true,
  ledgerConsentGranted: true,
};

const GOLDEN_OPEN = [
  "Namaste Papa ji, main Sahara bol rahi hoon.",
  "Main Sahara hoon — computer awaaz, doctor nahi. Baat likhi jaati hai; awaaz save nahi hoti.",
  "Aaj ke 10 minute ki kasrat karein?",
];

describe("content packs", () => {
  it("keeps golden hi opening lines byte-identical", () => {
    const r = runScript(knee, []);
    const sahara = r.turns.filter((x) => x.speaker === "sahara").map((x) => x.text);
    expect(sahara.slice(0, 3)).toEqual(GOLDEN_OPEN);
    expect(t("hi", "greeting.open", { greet: "Namaste", greetDeva: "नमस्ते", sal: "Papa ji", salDeva: "पापा जी" }).roman).toBe(
      GOLDEN_OPEN[0],
    );
  });

  it("has every master prompt id in all 14 locale packs", () => {
    const ids = masterPromptIds();
    for (const locale of LOCALES) {
      const pack = loadPromptPack(locale);
      expect(Object.keys(pack).sort()).toEqual(ids);
    }
  });

  it("flags Latin script mixed into a Punjabi spoken line", () => {
    expect(forbiddenScriptMix("pa", "Aaj di kasrat kariye ji?")).toBe(true);
    expect(forbiddenScriptMix("pa", "ਅੱਜ ਦੀ ਕਸਰਤ ਕਰੀਏ ਜੀ?")).toBe(false);
  });

  it("allows draft locales for simulator only, not real calls", () => {
    expect(canSelectCallLocale("te", { simulator: true })).toBe(true);
    expect(canSelectCallLocale("te", { simulator: false })).toBe(false);
    expect(canSelectCallLocale("hi", { simulator: false })).toBe(true);
    expect(canSelectCallLocale("en-IN", { simulator: false })).toBe(true);
  });
});