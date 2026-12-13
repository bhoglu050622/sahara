export type DictatePurpose = "ask" | "physio_note";

export type DictateResult =
  | { text: string; mode: "wispr" }
  | { text: ""; mode: "stub"; reason: string };

const WISPR_URL = "https://platform-api.wisprflow.ai/api/v1/dash/api";
const TIMEOUT_MS = 10_000;

export async function dictateFromAudio(
  audio: string,
  lang: "en" | "hi",
  purpose: DictatePurpose,
  fetchImpl: typeof fetch = fetch,
): Promise<DictateResult> {
  const key = process.env.WISPR_API_KEY?.trim();
  if (!key) {
    return { text: "", mode: "stub", reason: "no_key" };
  }
  if (!audio || audio.length > 2_000_000) {
    return { text: "", mode: "stub", reason: "invalid_audio" };
  }
  try {
    const res = await fetchImpl(WISPR_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        audio,
        language: [lang],
        context: {
          app: { type: purpose === "ask" ? "ai" : "other" },
          dictionary_context: ["Papa ji", "Rohit", "Dr. Neha Mehta", "Sahara", "physio"],
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      return { text: "", mode: "stub", reason: `http_${res.status}` };
    }
    const body = (await res.json()) as { text?: string; transcript?: string };
    const text = (body.text ?? body.transcript ?? "").trim();
    if (!text) return { text: "", mode: "stub", reason: "empty" };
    return { text, mode: "wispr" };
  } catch (err) {
    return { text: "", mode: "stub", reason: (err as Error).message || "error" };
  }
}