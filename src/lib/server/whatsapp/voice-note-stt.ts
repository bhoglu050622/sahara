/** Transcribe a family WhatsApp voice note (any of the 12 Indian languages + English). Gemini first, Sarvam fallback. */
export async function transcribeVoiceNote(
  bytes: Buffer,
  mime: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  const gemini = process.env.GEMINI_API_KEY?.trim();
  if (gemini) {
    try {
      const res = await fetchImpl(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(gemini),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(15_000),
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { inlineData: { mimeType: (mime || "audio/ogg").split(";")[0], data: bytes.toString("base64") } },
                  { text: "Transcribe this voice note verbatim in its original language (English, Hindi, Hinglish, Punjabi or any Indian language; Hindi/Hinglish may be written in Latin script). Output only the transcript." },
                ],
              },
            ],
          }),
        },
      );
      if (res.ok) {
        const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join(" ").trim();
        if (text) return text;
      }
    } catch {
      /* fall through to Sarvam */
    }
  }
  const sarvam = process.env.SARVAM_API_KEY?.trim();
  if (sarvam) {
    try {
      const form = new FormData();
      form.append("file", new Blob([new Uint8Array(bytes)], { type: (mime || "audio/ogg").split(";")[0] }), "note.ogg");
      form.append("model", "saarika:v2.5");
      form.append("language_code", "unknown");
      const res = await fetchImpl("https://api.sarvam.ai/speech-to-text", {
        method: "POST",
        headers: { "api-subscription-key": sarvam },
        body: form,
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) {
        const j = (await res.json()) as { transcript?: string };
        if (j.transcript?.trim()) return j.transcript.trim();
      }
    } catch {
      /* none */
    }
  }
  return null;
}
