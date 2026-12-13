import { z } from "zod";
import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { getProviderConfig, reserveSpend } from "@/v4/runtime/providers";
import { COACH_TEXT_MODEL, COACH_TEXT_THINKING } from "@/v4/live/config";
import { SAHARA_LIVE_SYSTEM_PROMPT } from "@/v4/live/system-prompt";
import { detectLocale, normalizeLocale } from "@/v4/live/lang";

export const dynamic = "force-dynamic";

const Body = z.object({
  event: z.string().min(1).max(400),
  utterance: z.string().max(400).optional(),
  langHint: z.string().max(20).optional(),
  history: z.array(z.string().max(300)).max(8).optional(),
});

const FALLBACK: Record<string, string> = {
  hi: "Shabaash Papa ji, dheere se haath upar le jaiye aur saans chhodiye.",
  "en-IN": "Well done Papa ji, raise your arms slowly and breathe out.",
};

/** Text-brain fallback when Gemini Live is unavailable: one short reply + its locale for Bulbul TTS. */
export async function POST(req: Request) {
  if (!sameOriginOk(req)) return apiError("origin", "Same-origin required", 403);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return apiError("invalid", "Invalid coach turn", 400);
  const { event, utterance, langHint, history } = parsed.data;
  const hint = normalizeLocale(langHint) ?? (utterance ? detectLocale(utterance) : "hi");
  const fallback = () =>
    Response.json({ reply: FALLBACK[hint] ?? FALLBACK.hi, locale: hint === "en-IN" ? "en-IN" : "hi", source: "fallback" }, { headers: { "Cache-Control": "no-store" } });

  const cfg = await getProviderConfig("gemini");
  if (!cfg?.apiKey || !(await reserveSpend("gemini", 1))) return fallback();

  const prompt = [
    history?.length ? "Recent turns:\n" + history.join("\n") : "",
    "App event: " + event,
    utterance ? "Papa ji just said: \"" + utterance + "\"" : "",
    utterance ? "Detected language of Papa ji: " + hint + ". Reply in exactly that language (English stays English, Hinglish stays Hinglish)." : "",
    "Reply with ONE short warm spoken sentence in the same language Papa ji used (default Hindi in Devanagari if unknown).",
    "Return JSON: {\"reply\": string, \"lang\": BCP-47 code like hi-IN, ta-IN, en-IN}.",
  ].filter(Boolean).join("\n");

  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + COACH_TEXT_MODEL + ":generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": cfg.apiKey },
      signal: AbortSignal.timeout(2_500),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SAHARA_LIVE_SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.5, maxOutputTokens: 160, responseMimeType: "application/json", thinkingConfig: COACH_TEXT_THINKING },
      }),
    });
    if (!res.ok) return fallback();
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const raw = body.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const json = JSON.parse(raw) as { reply?: string; lang?: string };
    const reply = json.reply?.trim();
    if (!reply || reply.length > 400) return fallback();
    return Response.json({ reply, locale: detectLocale(reply, json.lang ?? hint), source: "gemini" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fallback();
  }
}
