import { describe, expect, it } from "vitest";
import {
  detectRedFlag,
  matchFeedback,
  matchPain,
  matchPainSeverity,
  matchYesNo,
  normalize,
} from "@/lib/conversation/intents";

describe("normalize", () => {
  it("unifies Devanagari spelling variants and punctuation", () => {
    expect(normalize("हाँ!")).toBe(normalize("हां"));
    expect(normalize("थोड़ा")).toBe(normalize("थोड़ा"));
    expect(normalize("  Haan,   JI. ")).toBe("haan ji");
  });
});

describe("matchYesNo", () => {
  it.each(["haan", "Haan ji", "ha", "hau", "ji", "theek hai", "thik hai", "chalo", "ok", "OK beta", "हाँ", "हां जी", "जी", "ठीक है", "चलो", "haanji", "chalo na", "hya", "bilkul"])(
    "'%s' is yes",
    (t) => expect(matchYesNo(t)).toBe("yes"),
  );

  it.each(["nahi", "nahin", "na", "no", "ji nahi", "nahi ji", "नहीं", "ना", "mat karo"])("'%s' is no", (t) =>
    expect(matchYesNo(t)).toBe("no"),
  );

  it.each(["abhi nahi", "baad mein", "baad me karenge", "thodi der baad", "अभी नहीं", "बाद में", "abhi nahi beta"])(
    "'%s' is later",
    (t) => expect(matchYesNo(t)).toBe("later"),
  );

  it("does not match words that merely contain yes/no syllables", () => {
    expect(matchYesNo("naam")).toBeNull();
    expect(matchYesNo("hamesha")).toBeNull();
    expect(matchYesNo("kya bola")).toBeNull();
    expect(matchYesNo("")).toBeNull();
  });
});

describe("matchPain", () => {
  it.each([
    ["kam", "low"],
    ["bahut kam hai", "low"],
    ["thoda kam", "low"],
    ["koi dard nahi", "low"],
    ["nahi", "low"],
    ["कम", "low"],
    ["thoda", "medium"],
    ["thoda sa hai", "medium"],
    ["थोड़ा", "medium"],
    ["kuch kuch", "medium"],
    ["bahut", "high"],
    ["aaj bahut dard hai", "high"],
    ["zyada hai", "high"],
    ["बहुत", "high"],
    ["ज़्यादा", "high"],
    ["ghutna dukhta hai", "high"],
  ])("'%s' -> %s", (t, level) => expect(matchPain(t)).toBe(level));

  it("returns null for unrelated speech", () => {
    expect(matchPain("aaj mausam accha hai")).toBeNull();
  });
});

describe("detectRedFlag", () => {
  it.each([
    ["chakkar aa raha hai", "dizzy"],
    ["चक्कर", "dizzy"],
    ["sir ghoom raha hai", "dizzy"],
    ["seene mein dard", "chest"],
    ["छाती में दर्द है", "chest"],
    ["saans phool rahi hai", "breath"],
    ["सांस फूल रही है", "breath"],
    ["main gir gaya", "fall"],
    ["kal giri thi", "fall"],
    ["फिसल गई", "fall"],
    ["I fell yesterday", "fall"],
  ])("critical: '%s' -> %s in any phase", (t, category) => {
    expect(detectRedFlag(t, { includeSharpPain: false })?.category).toBe(category);
    expect(detectRedFlag(t, { includeSharpPain: true })?.category).toBe(category);
  });

  it.each(["tees uthi", "ghutna dukhta hai", "बहुत दर्द हो रहा है", "tez dard", "टीस"])(
    "sharp pain '%s' stops only during exercise",
    (t) => {
      expect(detectRedFlag(t, { includeSharpPain: true })?.category).toBe("sharp_pain");
      expect(detectRedFlag(t, { includeSharpPain: false })).toBeNull();
    },
  );

  it("asks to confirm when a symptom is mentioned with ambiguous negation", () => {
    const flag = detectRedFlag("chakkar nahi hai", { includeSharpPain: true });
    expect(flag?.category).toBe("dizzy");
    expect(flag?.needsConfirm).toBe(true);
  });

  it("ignores normal answers", () => {
    for (const t of ["haan", "theek hai", "thoda dard", "koi dard nahi", "saans le li", "kam"]) {
      expect(detectRedFlag(t, { includeSharpPain: true })).toBeNull();
    }
  });

  it("does not flag blood pressure or heart medicine phrases", () => {
    expect(detectRedFlag("blood pressure theek hai", { includeSharpPain: true })).toBeNull();
    expect(detectRedFlag("heart ki dawai le li", { includeSharpPain: true })).toBeNull();
  });
});

describe("matchFeedback", () => {
  it.each([
    ["theek hai", "fine"],
    ["haan theek laga", "fine"],
    ["nahi", "fine"],
    ["koi dard nahi", "fine"],
    ["अच्छा लगा", "fine"],
    ["thoda dard hai", "mild"],
    ["halka sa dard", "mild"],
    ["थोड़ा दर्द", "mild"],
    ["haan dard hai", "pain_unspecified"],
    ["दर्द है", "pain_unspecified"],
    ["theek nahi laga", "discomfort"],
    ["ठीक नहीं", "discomfort"],
    ["bas ab", "stop"],
    ["ruko", "stop"],
  ])("'%s' -> %s", (t, kind) => expect(matchFeedback(t)).toBe(kind));

  it("returns null for unclear answers", () => {
    expect(matchFeedback("kya")).toBeNull();
  });
});

describe("matchPainSeverity", () => {
  it("maps follow-up answers", () => {
    expect(matchPainSeverity("thoda")).toBe("mild");
    expect(matchPainSeverity("bahut")).toBe("severe");
    expect(matchPainSeverity("bahut zyada")).toBe("severe");
    expect(matchPainSeverity("hmm")).toBeNull();
  });
});
