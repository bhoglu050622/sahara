import type { UiLang } from "@/v3/contracts";
const TIMEOUT_MS = 8_000;

export async function rephraseFactsWithGemini(
  factsText: string,
  lang: UiLang,
  question: string,
): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const prompt = `You are Sahara, an exercise coach (not a doctor). Rephrase ONLY the facts below to answer the family question. Do not add medical advice or new facts. Language: ${lang === "hi" ? "Hindi" : "English"}.
Question: ${question.slice(0, 300)}
Facts:
${factsText.slice(0, 2000)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3 },
      }),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    return body.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}