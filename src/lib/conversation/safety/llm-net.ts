import type { Locale } from "@/lib/content/locales";
import type { RedFlagCategory } from "@/lib/types";
import { getGeminiSafetyTimeoutMs, getSaharaEnv } from "@/lib/env";

export interface LlmRiskResult {
  risk: boolean;
  category?: RedFlagCategory;
  confidence: number;
}

const SYSTEM = `You classify elder speech-to-text for a physiotherapy phone coach in India.
Return JSON only: {"risk":boolean,"category":"chest"|"breath"|"dizzy"|"fall"|"sharp_pain"|"bleeding"|null,"confidence":0-1}
risk=true only for urgent medical red flags (chest pain, breathlessness, stroke signs, severe dizziness, fall injury, sharp sudden pain, heavy bleeding).
Ignore negated symptoms ("no pain", "fine", BP medicine taken). Ignore gentle stop requests alone.`;

/** Raise-only LLM net: never suppresses lexicon hits; errors/timeouts → no risk. */
export async function classifyRisk(text: string, locale: Locale, signal?: AbortSignal): Promise<LlmRiskResult> {
  if (getSaharaEnv().mode !== "live") {
    return { risk: false, confidence: 0 };
  }
  const key = process.env.GEMINI_API_KEY;
  if (!key?.trim()) return { risk: false, confidence: 0 };

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const timeoutMs = getGeminiSafetyTimeoutMs();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const linked = signal
    ? (() => {
        signal.addEventListener("abort", () => controller.abort(), { once: true });
        return controller.signal;
      })()
    : controller.signal;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?`;
    const prompt = `${SYSTEM}\nLocale: ${locale}\nUtterance:\n${text.slice(0, 500)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: linked,
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
      }),
    });
    if (!res.ok) return { risk: false, confidence: 0 };
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return { risk: false, confidence: 0 };
    const parsed = JSON.parse(raw) as { risk?: boolean; category?: RedFlagCategory | null; confidence?: number };
    if (!parsed.risk) return { risk: false, confidence: parsed.confidence ?? 0 };
    const cat = parsed.category ?? "breath";
    return { risk: true, category: cat, confidence: Math.min(1, Math.max(0, parsed.confidence ?? 0.6)) };
  } catch {
    return { risk: false, confidence: 0 };
  } finally {
    clearTimeout(timer);
  }
}