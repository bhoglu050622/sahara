import { describe, expect, it, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";

const FEMALE_BULBUL = new Set([
  "roopa_hi_companion",
  "ishita_en_customer",
  "roopa_bn_conversational",
  "pooja_gu_conversational",
  "chaitra_kn_conversation",
  "ishita_mr_conversational",
  "kavitha_te_conversation",
]);
const FEMALE_AZURE = /(Yashica|Gul|Swara|Neerja|Tanishaa|Dhwani|Sapna|Sobhana|Aarohi|Subhasini|Vaani|Pallavi|Shruti)Neural$/;

describe("female voice on every language", () => {
  const dir = path.join(process.cwd(), "content");
  const locales = fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, "voices.json")));
  it("covers all 14 locales", () => {
    expect(locales.length).toBeGreaterThanOrEqual(14);
  });
  for (const loc of locales) {
    it(loc + " uses a female Bulbul speaker and female Azure fallback", () => {
      const v = JSON.parse(fs.readFileSync(path.join(dir, loc, "voices.json"), "utf8"));
      if (v.bulbul) expect(FEMALE_BULBUL.has(v.bulbul.speaker)).toBe(true);
      expect(v.azure.voice).toMatch(FEMALE_AZURE);
    });
  }
});

describe("in-memory dynamic TTS cache", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  it("second identical line returns from memory without a Sarvam call", async () => {
    process.env.SARVAM_API_KEY = "test-key";
    const mod = await import("../src/tts/bulbul");
    mod.clearDynamicTtsMemCache();
    const audio = Buffer.from("abc").toString("base64");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      new Response(JSON.stringify({ audios: [audio] }), { status: 200 }),
    );
    const text = "Namaste ji, unique cache line " + Date.now();
    const a = await mod.synthesizeDynamicLine("hi", text, { format: "ulaw" });
    const callsAfterFirst = fetchSpy.mock.calls.length;
    const t0 = performance.now();
    const b = await mod.synthesizeDynamicLine("hi", text, { format: "ulaw" });
    expect(performance.now() - t0).toBeLessThan(20);
    expect(fetchSpy.mock.calls.length).toBe(callsAfterFirst);
    expect(b.ulaw.equals(a.ulaw)).toBe(true);
  });
});
