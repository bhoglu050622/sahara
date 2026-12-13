import "server-only";
import { getProviderConfig } from "@/v4/runtime/providers";

const TIMEOUT_MS = 2500;

/** Short non-diagnostic coach reply; null → use deterministic fallback. */
export async function geminiSandboxReply(utterance: string, lang: string): Promise<string | null> {
  const fromVault = await getProviderConfig("gemini");
  const apiKey = fromVault?.apiKey ?? process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const prompt = `You are Sahara, a warm exercise coach for Indian elders (not a doctor, no diagnosis).
Respond in 1-2 short sentences to this interrupted phrase during gentle exercise: "${utterance.slice(0, 280)}".
Language hint: ${lang}. Never give medical advice. If pain or dizziness, tell them to sit and rest.`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 120 },
      }),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = body.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text && text.length < 600 ? text : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}