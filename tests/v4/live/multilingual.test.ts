import { describe, expect, it } from "vitest";
import { MULTILINGUAL_PAIN, MULTILINGUAL_STOP, detectLocale, detectSafety } from "@/v4/live/lang";
import { LANGUAGES, LANGUAGE_CHOICES, SARVAM_LANG_CODES, languageMeta, toSarvamCode, ttsToSarvam } from "@/v4/live/languages";
import {
  FALLBACK_REPLIES,
  INITIAL_LANGUAGE_TRACK,
  detectTurnLanguage,
  languageChoiceEvent,
  nextLanguageTrack,
  resolveReplyLanguage,
} from "@/v4/live/language-track";
import { SAHARA_LIVE_SYSTEM_PROMPT, kickoffText } from "@/v4/live/system-prompt";

/** One native-script sentence per Sarvam language (en-IN is Latin). */
const NATIVE: Record<string, string> = {
  "en-IN": "Yes I am ready for the exercise",
  "hi-IN": "हाँ जी, मैं तैयार हूँ",
  "ta-IN": "ஆமாம், நான் தயார்",
  "te-IN": "అవును, నేను సిద్ధంగా ఉన్నాను",
  "kn-IN": "ಹೌದು, ನಾನು ಸಿದ್ಧ",
  "ml-IN": "അതെ, ഞാൻ തയ്യാറാണ്",
  "mr-IN": "हो, मी तयार आहे",
  "bn-IN": "হ্যাঁ, আমি তৈরি",
  "gu-IN": "હા, હું તૈયાર છું",
  "pa-IN": "ਹਾਂ ਜੀ, ਮੈਂ ਤਿਆਰ ਹਾਂ",
  "od-IN": "ହଁ, ମୁଁ ପ୍ରସ୍ତୁତ",
};

describe("language registry — all 11 Sarvam languages", () => {
  it("has 11 languages + Auto, Odia as od-IN", () => {
    expect(SARVAM_LANG_CODES).toHaveLength(11);
    expect(LANGUAGES.map((l) => l.code)).toEqual([...SARVAM_LANG_CODES]);
    expect(LANGUAGE_CHOICES).toHaveLength(12);
    expect(LANGUAGE_CHOICES[0].choice).toBe("auto");
    expect(toSarvamCode("or-IN")).toBe("od-IN");
    expect(toSarvamCode("Odia")).toBe("od-IN");
  });
  it.each(SARVAM_LANG_CODES.map((c) => [c]))("%s round-trips through tts locale, name and detection", (code) => {
    const meta = languageMeta(code)!;
    expect(toSarvamCode(meta.tts)).toBe(code);
    expect(toSarvamCode(meta.english)).toBe(code);
    expect(ttsToSarvam(meta.tts)).toBe(code);
    expect(ttsToSarvam(detectLocale(NATIVE[code]))).toBe(code);
    expect(detectTurnLanguage(NATIVE[code])).toBe(code);
    expect(FALLBACK_REPLIES[code].length).toBeGreaterThan(10);
    expect(ttsToSarvam(detectLocale(FALLBACK_REPLIES[code], meta.tts))).toBe(code);
  });
});

describe("per-turn language detection + mid-conversation switches", () => {
  it("detects romanized code-mix and keeps short ambiguous turns in the current language", () => {
    expect(detectTurnLanguage("haan ji, main theek hoon")).toBe("hi-IN");
    expect(detectTurnLanguage("vanakkam, romba nalla irukku")).toBe("ta-IN");
    expect(detectTurnLanguage("chaala baagunnara andi")).toBe("te-IN");
    expect(detectTurnLanguage("kem cho, majama")).toBe("gu-IN");
    expect(detectTurnLanguage("I am feeling good today")).toBe("en-IN");
    expect(detectTurnLanguage("ok", "ta-IN")).toBe("ta-IN");
    expect(detectTurnLanguage("", "bn-IN")).toBe("bn-IN");
    expect(detectTurnLanguage("हो, मी आलो", "mr-IN")).toBe("mr-IN");
  });
  it("counts switches Hindi → Tamil → English → Tamil, ignoring repeats", () => {
    let t = INITIAL_LANGUAGE_TRACK;
    for (const said of ["हाँ जी, शुरू करते हैं", "हाँ", "ஆமாம், நான் தயார்", "ok", "Now let us do it in English", "போதுமா?"]) {
      t = nextLanguageTrack(t, detectTurnLanguage(said, t.current));
    }
    expect(t).toEqual({ current: "ta-IN", previous: "en-IN", switches: 3 });
    expect(nextLanguageTrack(t, null)).toBe(t);
  });
  it("pill choice beats the utterance; otherwise the utterance beats a stale hint", () => {
    expect(resolveReplyLanguage({ utterance: "ஆமாம்", hint: "hi" })).toEqual({ reply: "ta-IN", detected: "ta-IN", explicit: false });
    expect(resolveReplyLanguage({ utterance: "ஆமாம்", hint: "hi", choice: "kn-IN" })).toMatchObject({ reply: "kn-IN", detected: "ta-IN", explicit: true });
    expect(resolveReplyLanguage({ hint: "te-IN", choice: "auto" })).toEqual({ reply: "te-IN", detected: null, explicit: false });
    expect(resolveReplyLanguage({})).toMatchObject({ reply: "hi-IN" });
  });
  it("builds bracketed [language] app events for Gemini Live", () => {
    expect(languageChoiceEvent("od-IN")).toMatch(/^\[language\] .*Odia.*od-IN.*right now/);
    expect(languageChoiceEvent("ta-IN", true)).toContain("[RESUME]");
    expect(languageChoiceEvent("auto")).toMatch(/^\[language\] Auto/);
  });
  it("system prompt lists all 11 languages and per-turn switching rules", () => {
    for (const l of LANGUAGES) {
      expect(SAHARA_LIVE_SYSTEM_PROMPT).toContain(l.english);
      expect(SAHARA_LIVE_SYSTEM_PROMPT).toContain(l.code);
    }
    for (const w of ["EVERY single turn", "Tanglish", "[language]", "mid-conversation", "native script"]) expect(SAHARA_LIVE_SYSTEM_PROMPT).toContain(w);
    expect(kickoffText({ english: "Tamil", code: "ta-IN" })).toContain("Greet him warmly in Tamil");
  });
});

describe("deterministic multilingual safety", () => {
  it.each([
    ["ruko", "hi-IN"], ["रुक जाइए", "hi-IN"], ["bas karo", "hi-IN"], ["bas", "hi-IN"], ["bas bas ji", "hi-IN"],
    ["please stop", "en-IN"], ["that's enough", "en-IN"],
    ["நிறுத்துங்க", "ta-IN"], ["podhum", "ta-IN"], ["nillunga", "ta-IN"],
    ["ఆపండి", "te-IN"], ["aagu", "te-IN"], ["ika chaalu", "te-IN"],
    ["ಸಾಕು", "kn-IN"], ["nillisi", "kn-IN"],
    ["മതി", "ml-IN"], ["nirthu", "ml-IN"],
    ["थांबा", "mr-IN"], ["thamba", "mr-IN"],
    ["থামুন", "bn-IN"], ["thamo", "bn-IN"],
    ["ઉભા રહો", "gu-IN"], ["ubha raho", "gu-IN"],
    ["ਰੁਕੋ ਜੀ", "pa-IN"], ["ਬੱਸ", "pa-IN"],
    ["ରୁହନ୍ତୁ", "od-IN"], ["raha", "od-IN"],
  ])("stop: %s → %s", (text, lang) => {
    expect(detectSafety(text)).toMatchObject({ kind: "stop", lang });
    expect(MULTILINGUAL_STOP.test(text)).toBe(true);
  });

  it.each([
    ["bahut dard ho raha hai", "hi-IN", true], ["घुटने में दर्द है", "hi-IN", false], ["chakkar aa raha hai", "hi-IN", false],
    ["I have chest pain", "en-IN", true], ["my knee hurts", "en-IN", false], ["feeling dizzy", "en-IN", true],
    ["romba valikkudhu", "ta-IN", true], ["முட்டி வலி", "ta-IN", false],
    ["చాలా నొప్పిగా ఉంది", "te-IN", true], ["ತುಂಬಾ ನೋವು", "kn-IN", true], ["വേദനയുണ്ട്", "ml-IN", false],
    ["गुडघा दुखतंय", "mr-IN", false], ["খুব ব্যথা", "bn-IN", true], ["ઘૂંટણ દુખે છે", "gu-IN", false],
    ["ਬਹੁਤ ਦਰਦ", "pa-IN", true], ["ବହୁତ କଷ୍ଟ ହେଉଛି", "od-IN", true],
  ])("pain: %s → %s (severe %s)", (text, lang, severe) => {
    expect(detectSafety(text)).toMatchObject({ kind: "pain", lang, severe });
    expect(MULTILINGUAL_PAIN.test(text)).toBe(true);
  });

  it.each([
    "haath upar karo", "bas thoda aur", "ho raha hai", "kal aane vali hai", "chalu karo", "dard nahi hai", "koi dard nahi",
    "no pain", "it doesn't hurt", "வலி இல்லை", "வலிமை", "నొప్పి లేదు", "ನೋವು ಇಲ್ಲ", "വേദന ഇല്ല", "ব্যথা নেই",
    "દુખાવો નથી", "ਦਰਦ ਨਹੀਂ", "କଷ୍ଟ ନାହିଁ", "main theek hoon, chaliye shuru karte hain", "painting", "",
  ])("no trigger: %j", (text) => {
    expect(detectSafety(text).kind).toBeNull();
  });

  it("negation needs to close the phrase: 'dard nahi ruk raha' still counts as pain", () => {
    expect(detectSafety("dard nahi ruk raha").kind).toBe("pain");
  });

  it("is fast enough for the stop path (<50 ms worst case, ~µs typical)", () => {
    const long = "aaj main bahut khush hoon aur haath dheere dheere upar kar raha hoon ".repeat(6);
    const t0 = performance.now();
    for (let i = 0; i < 200; i++) detectSafety(long);
    expect((performance.now() - t0) / 200).toBeLessThan(5);
  });
});
