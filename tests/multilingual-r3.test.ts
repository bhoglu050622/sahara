import { describe, expect, it } from "vitest";
import { runScript, type EngineConfig } from "@/lib/conversation/engine";
import { matchPain, matchYesNo } from "@/lib/conversation/intents";
import { fillPrompt, t } from "@/lib/content";
import { MASTER_PROMPTS, PROMPT_PACKS } from "@/lib/content/packs-data";
import { loadTerms } from "@/lib/content/terms";
import { devanagariLetters, forbiddenScriptMix, hasLatinWord, stripPlaceholders } from "@/lib/content/script-purity";
import type { Locale } from "@/lib/content/locales";
import { hi } from "@/lib/i18n/messages/hi";
import { MESSAGE_CATALOGS, type UiLocale } from "@/lib/i18n";


const gateNo = ["nahi", "nahi"] as const;

function sampleParams(locale: Locale): Record<string, string> {
  const terms = loadTerms(locale);
  const greet = terms.greeting;
  const sal = terms.salutations["Papa ji"] ?? { display: "Papa ji", spoken: "Papa ji" };
  const ord = terms.ordinals[0]!;
  const w = terms.countWords[0]!;
  const bp = terms.bodyParts.knee_pain!;
  const ex = terms.exercises.sit_to_stand!;
  return {
    greet: greet.display,
    greetDeva: greet.spoken,
    sal: sal.display,
    salDeva: sal.spoken,
    ordinal: ord.display,
    ordinalDeva: ord.spoken,
    word: w.display,
    wordDeva: w.spoken,
    exName: ex.display,
    exNameDeva: ex.spoken,
    bodyPart: bp.display,
    bodyPartDeva: bp.spoken,
    praise: terms.praise.display,
    praiseDeva: terms.praise.spoken,
    timePhrase: terms.time.tomorrowMorning.display,
    timePhraseDeva: terms.time.tomorrowMorning.spoken,
    timeDevaSuffix: terms.time.tomorrowConfirmSuffix.spoken,
    timeCap: "Kal",
    family: "Rohit",
    familyDeva: locale === "pa" ? "ਰੋਹਿਤ" : locale === "bn" ? "রোহিত" : locale === "ta" ? "ரோஹித்" : locale === "ur" ? "روہت" : "Rohit",
    move: ex.display,
    moveDeva: ex.spoken,
    countLabel: w.display,
    countLabelDeva: w.spoken,
  };
}

function noUnexpectedLatin(spoken: string): boolean {
  const bare = stripPlaceholders(spoken).replace(/\b(Sahara|WhatsApp|OTP|112|GATHER|safety|alert)\b/gi, "");
  return !hasLatinWord(bare);
}

function spokenAfterSubstitution(locale: Locale): string[] {
  const pack = PROMPT_PACKS[locale];
  const params = sampleParams(locale);
  const lines: string[] = [];
  const hiPack = PROMPT_PACKS.hi;
  for (const id of Object.keys(MASTER_PROMPTS)) {
    const entry = pack[id];
    if (locale !== "hi" && entry.spoken === hiPack[id]?.spoken) continue;
    const filled = fillPrompt(entry, params);
    lines.push(filled.spoken);
  }
  return lines;
}

describe("R3 placeholder terms", () => {
  it.each(["pa", "ta", "bn", "ur"] as Locale[])("locale %s intents recognise native yes/pain", (locale) => {
    if (locale === "pa") {
      expect(matchYesNo("ਹਾਂ ਜੀ", locale)).toBe("yes");
      expect(matchPain("ਥੋੜ੍ਹਾ", locale)).toBe("medium");
    }
    if (locale === "ta") {
      expect(matchYesNo("ஆமா", locale)).toBe("yes");
      expect(matchPain("கொஞ்சம்", locale)).toBe("medium");
    }
    if (locale === "bn") {
      expect(matchYesNo("হ্যাঁ", locale)).toBe("yes");
      expect(matchPain("একটু", locale)).toBe("medium");
    }
    if (locale === "ur") {
      expect(matchYesNo("ہاں", locale)).toBe("yes");
      expect(matchPain("تھوڑا", locale)).toBe("medium");
    }
  });

  it.each(["pa", "ta", "bn", "ur"] as Locale[])(
    "happy-path spoken lines have no Devanagari and no Latin words for %s",
    (locale) => {
      for (const spoken of spokenAfterSubstitution(locale)) {
        expect(devanagariLetters(stripPlaceholders(spoken)), spoken).toBe(false);
        expect(noUnexpectedLatin(spoken), spoken).toBe(true);
        expect(forbiddenScriptMix(locale, spoken), spoken).toBe(false);
      }
    },
  );

  it("runs a full Punjabi knee session with native replies", () => {
    const cfg: EngineConfig = {
      salutation: "Papa ji",
      condition: "knee_pain",
      language: "punjabi_hindi",
      locale: "pa",
      callTime: "07:30",
      quick: true,
      ledgerConsentGranted: true,
      sessionDate: "2026-12-11",
    };
    const r = runScript(cfg, ["ਹਾਂ ਜੀ", ...gateNo, "ਥੋੜ੍ਹਾ", "theek hai", "haan", "theek", "koi dard nahi", "kam", "haan"]);
    expect(r.state.status).toBe("completed");
    const speak = r.turns.filter((x) => x.speaker === "sahara").map((x) => x.speak ?? x.alt ?? "");
    expect(speak.some((s) => devanagariLetters(s))).toBe(false);
    expect(speak.join(" ")).toMatch(/ਇੱਕ/);
  });

  it("stops a Punjabi call on chest pain with Gurmukhi stop line", () => {
    const cfg: EngineConfig = {
      salutation: "Papa ji",
      condition: "knee_pain",
      language: "punjabi_hindi",
      locale: "pa",
      callTime: "07:30",
      quick: true,
      ledgerConsentGranted: true,
      sessionDate: "2026-12-11",
    };
    const pain = "ਮੇਰੀ ਛਾਤੀ ਵਿੱਚ ਬਹੁਤ ਦਰਦ ਹੋ ਰਿਹਾ ਹੈ";
    const r = runScript(cfg, ["ਹਾਂ ਜੀ", ...gateNo, pain]);
    expect(r.state.status).toBe("stopped");
    expect(r.state.redFlag?.quote).toBe(pain);
    const stopLine = t("pa", "alert.stop_now", sampleParams("pa")).deva;
    expect(stopLine).toMatch(/ਰੁਕ/);
    expect(/[\u0A00-\u0A7F]/.test(stopLine)).toBe(true);
  });
});

const REGIONAL_UI: UiLocale[] = ["pa", "bn", "mr", "te", "ta", "gu", "kn", "ml", "or", "as", "ur"];

describe("R3 UI messages", () => {
  it("regional locales are not mostly copies of hi.json", () => {
    const keys = Object.keys(hi);
    for (const locale of REGIONAL_UI) {
      const table = MESSAGE_CATALOGS[locale];
      let same = 0;
      for (const key of keys) {
        if (table[key] === hi[key as keyof typeof hi]) same++;
      }
      const pct = same / keys.length;
      expect(pct, locale).toBeLessThanOrEqual(0.05);
    }
  });
});