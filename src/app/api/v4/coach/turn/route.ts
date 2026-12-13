import { z } from "zod";
import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { getProviderConfig, reserveSpend } from "@/v4/runtime/providers";
import { COACH_TEXT_MODEL, COACH_TEXT_THINKING } from "@/v4/live/config";
import { SAHARA_LIVE_SYSTEM_PROMPT } from "@/v4/live/system-prompt";
import { detectLocale } from "@/v4/live/lang";
import { languageMeta } from "@/v4/live/languages";
import { FALLBACK_REPLIES, resolveReplyLanguage } from "@/v4/live/language-track";

export const dynamic = "force-dynamic";

const Body = z.object({
  event: z.string().min(1).max(400),
  utterance: z.string().max(400).optional(),
  /** Last reply / detected language. Only a tie-breaker: the utterance's own language beats it. */
  langHint: z.string().max(20).optional(),
  /** Explicit language pill ("auto" or a Sarvam code). Beats the utterance's language until changed. */
  langChoice: z.string().max(20).optional(),
  history: z.array(z.string().max(300)).max(8).optional(),
});

/**
 * Text-brain fallback when Gemini Live is unavailable: one short reply + its locale for Bulbul TTS.
 * Language is decided per turn (never session-locked): pill choice > the utterance's own language > langHint.
 */
export async function POST(req: Request) {
  if (!sameOriginOk(req)) return apiError("origin", "Same-origin required", 403);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return apiError("invalid", "Invalid coach turn", 400);
  const { event, utterance, langHint, langChoice, history } = parsed.data;
  const lang = resolveReplyLanguage({ choice: langChoice, utterance, hint: langHint });
  const meta = languageMeta(lang.reply)!;
  const headers = { "Cache-Control": "no-store" };
  const fallback = () =>
    Response.json(
      { reply: FALLBACK_REPLIES[lang.reply], locale: meta.tts, language: lang.reply, detectedLanguage: lang.detected, source: "fallback" },
      { headers },
    );

  const cfg = await getProviderConfig("gemini");
  if (!cfg?.apiKey || !(await reserveSpend("gemini", 1))) return fallback();

  const target = meta.english + " (" + lang.reply + ")";
  const prompt = [
    history?.length ? "Recent turns:\n" + history.join("\n") : "",
    "App event: " + event,
    utterance ? "Papa ji just said: \"" + utterance + "\"" : "",
    lang.explicit
      ? "Papa ji picked " + target + " on the language buttons. Reply in " + meta.english + " only."
      : utterance
        ? "Detected language of this turn: " + target + ". Reply in exactly that language or code-mix (English stays English, Hinglish stays Hinglish, Tanglish stays Tanglish)."
        : "Reply in " + target + ".",
    "Reply with ONE short warm spoken sentence. Native script for regional languages; Latin only for romanized code-mix.",
    "Return JSON: {\"reply\": string, \"lang\": BCP-47 code like hi-IN, ta-IN, en-IN, od-IN}.",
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
    const locale = detectLocale(reply, json.lang ?? lang.reply);
    return Response.json({ reply, locale, language: lang.reply, detectedLanguage: lang.detected, source: "gemini" }, { headers });
  } catch {
    return fallback();
  }
}
