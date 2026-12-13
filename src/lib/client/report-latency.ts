/** Best-effort POST of a voice-to-voice sample (never throws to callers). */
export function reportVoiceToVoiceMs(
  voiceToVoiceMs: number,
  source: "browser" | "browser-l1" | "gateway" = "browser",
): void {
  if (typeof voiceToVoiceMs !== "number" || !Number.isFinite(voiceToVoiceMs)) return;
  void fetch("/api/metrics/latency", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ voiceToVoiceMs: Math.round(voiceToVoiceMs), source }),
  }).catch(() => {});
}