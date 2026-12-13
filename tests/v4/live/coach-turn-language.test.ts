import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const provider = vi.hoisted(() => ({ key: null as string | null }));
vi.mock("@/v4/runtime/providers", () => ({
  getProviderConfig: vi.fn(async () => (provider.key ? { apiKey: provider.key } : null)),
  reserveSpend: vi.fn(async () => true),
}));
vi.mock("@/v4/server/csrf", () => ({ sameOriginOk: () => true }));

import { POST } from "@/app/api/v4/coach/turn/route";

type Turn = { reply: string; locale: string; language: string; detectedLanguage: string | null; source: string };

const turn = async (body: Record<string, unknown>): Promise<Turn> => {
  const res = await POST(new Request("http://localhost/api/v4/coach/turn", { method: "POST", body: JSON.stringify({ event: "[papa spoke]", ...body }) }));
  expect(res.status).toBe(200);
  return (await res.json()) as Turn;
};

afterEach(() => {
  provider.key = null;
  vi.unstubAllGlobals();
});

describe("/api/v4/coach/turn per-turn language (fallback replies)", () => {
  it("follows Papa ji Hindi → Tamil → English even with a stale langHint", async () => {
    let hint = "hi";
    const seen: string[] = [];
    for (const utterance of ["हाँ जी, मैं तैयार हूँ", "ஆமாம், நான் தயார்", "Okay I am ready now"]) {
      const r = await turn({ utterance, langHint: hint });
      seen.push(r.detectedLanguage!);
      expect(r.language).toBe(r.detectedLanguage);
      hint = r.locale;
    }
    expect(seen).toEqual(["hi-IN", "ta-IN", "en-IN"]);
  });

  it("speaks each of the 11 languages in its own script and Bulbul locale", async () => {
    const cases: [string, string, string][] = [
      ["en-IN", "en-IN", "Well done"], ["hi-IN", "hi", "शाबाश"], ["ta-IN", "ta", "சபாஷ்"], ["te-IN", "te", "శభాష్"],
      ["kn-IN", "kn", "ಶಭಾಷ್"], ["ml-IN", "ml", "അച്ഛാ"], ["mr-IN", "mr", "बाबा"], ["bn-IN", "bn", "বাবা"],
      ["gu-IN", "gu", "બાપુજી"], ["pa-IN", "pa", "ਪਾਪਾ"], ["od-IN", "or", "ବାପା"],
    ];
    for (const [code, locale, word] of cases) {
      const r = await turn({ langChoice: code });
      expect(r).toMatchObject({ language: code, locale, source: "fallback", detectedLanguage: null });
      expect(r.reply).toContain(word);
    }
  });

  it("an explicit pill choice beats the utterance's language", async () => {
    const r = await turn({ utterance: "ஆமாம், நான் தயார்", langHint: "ta", langChoice: "te-IN" });
    expect(r).toMatchObject({ language: "te-IN", detectedLanguage: "ta-IN", locale: "te" });
  });
});

describe("/api/v4/coach/turn Gemini prompt", () => {
  beforeEach(() => {
    provider.key = "k";
  });
  it("tells Gemini this turn's detected language and returns it", async () => {
    const fetchImpl = vi.fn(async (_u: unknown, init?: RequestInit) => {
      const prompt = JSON.parse(String(init?.body)).contents[0].parts[0].text as string;
      expect(prompt).toContain("Detected language of this turn: Tamil (ta-IN)");
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ reply: "சரி அப்பா, மெதுவாக.", lang: "ta-IN" }) }] } }] }));
    });
    vi.stubGlobal("fetch", fetchImpl);
    const r = await turn({ utterance: "ஆமாம்", langHint: "hi" });
    expect(r).toMatchObject({ source: "gemini", locale: "ta", detectedLanguage: "ta-IN" });
  });
});
