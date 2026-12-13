import { getSaharaEnv } from "@/lib/env";
import type { P3FeatureRow, P3FeaturesResponse } from "@/v3/contracts/p3";

let cache: { at: number; body: P3FeaturesResponse } | undefined;

function has(key: string | undefined): boolean {
  return Boolean(key?.trim());
}

export function buildP3Features(now = new Date()): P3FeaturesResponse {
  const env = getSaharaEnv();
  const mode = env.mode === "live" ? "live" : "demo";
  const sarvamLive = has(process.env.SARVAM_API_KEY);
  const geminiLive = has(process.env.GEMINI_API_KEY);
  const exotelLive = has(process.env.EXOTEL_SID);
  const waLive = has(process.env.META_WHATSAPP_TOKEN);

  const telephonyStatus = (): P3FeatureRow["status"] => {
    if (mode === "demo") return "demo";
    if (exotelLive || has(process.env.VOBIZ_AUTH_ID)) return "live";
    return "needs_key";
  };

  const features: P3FeatureRow[] = [
    {
      id: "sarvam-voice",
      label: "Sarvam Bulbul voice",
      kind: "ai",
      status: sarvamLive ? "live" : mode === "demo" ? "demo" : "needs_key",
      provider: "sarvam",
      model: "bulbul",
      honestNote: sarvamLive
        ? "Hindi and Punjabi call clips can be synthesized live."
        : "Pre-recorded Hindi/Punjabi clips play locally; live TTS needs a Sarvam key.",
      languages: ["hi", "pa", "en"],
    },
    {
      id: "wispr-dictation",
      label: "Browser voice input",
      kind: "ai",
      status: "live",
      provider: "rules",
      honestNote:
        "Browser voice (Web Speech) for family dictation on stage — no live Wispr Flow API at this hackathon.",
      languages: ["hi", "pa", "en"],
    },
    {
      id: "ask-sahara",
      label: "Ask Sahara",
      kind: "ai",
      status: geminiLive ? "live" : "demo",
      provider: geminiLive ? "gemini" : "rules",
      model: geminiLive ? process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite" : undefined,
      honestNote: geminiLive
        ? "Answers are rules-first, optionally rephrased by Gemini from call facts only."
        : "Answers use on-device rules from seeded call facts (no Gemini key).",
      languages: ["hi", "en"],
    },
    {
      id: "safety-guardrail",
      label: "Safety guardrail",
      kind: "ai",
      status: "live",
      provider: "rules",
      honestNote: "Stop words, red flags, and pain thresholds run on every utterance and keypad input.",
      languages: ["hi", "pa", "en"],
    },
    {
      id: "adaptive-pacing",
      label: "Adaptive pacing",
      kind: "ai",
      status: "live",
      provider: "rules",
      honestNote: "Recent pain and stop-9 events slow the next session automatically.",
    },
    {
      id: "rehab-personalizer",
      label: "Rehab personalizer",
      kind: "ai",
      status: "live",
      provider: "rules",
      honestNote: "Next moves and reps come from the active program and pain history.",
    },
    {
      id: "weekly-summary-audio",
      label: "Weekly summary audio",
      kind: "ai",
      status:
        sarvamLive && process.env.SAHARA_ALLOW_TTS_SPEND === "1"
          ? "live"
          : geminiLive || mode === "demo"
            ? "demo"
            : "needs_key",
      provider: sarvamLive ? "sarvam" : geminiLive ? "gemini" : "template",
      honestNote:
        sarvamLive && process.env.SAHARA_ALLOW_TTS_SPEND === "1"
          ? "Weekly text can be read aloud via Sarvam when spend is allowed."
          : "Weekly summary text is generated; audio is template-only without Sarvam spend flag.",
      languages: ["hi", "en"],
    },
    {
      id: "whatsapp",
      label: "WhatsApp family updates",
      kind: "system",
      status: mode === "demo" ? "demo" : waLive ? "live" : "needs_key",
      provider: waLive ? "meta" : "wa_me",
      honestNote:
        mode === "demo"
          ? "Messages stay in the demo inbox (simulated delivery)."
          : waLive
            ? "Meta WhatsApp Cloud API can send when configured."
            : "Opens wa.me links until Meta token is configured.",
    },
    {
      id: "telephony",
      label: "Telephony",
      kind: "system",
      status: telephonyStatus(),
      provider: process.env.SAHARA_TELEPHONY ?? "fake",
      honestNote:
        mode === "demo"
          ? "Calls use the in-browser fake carrier for the live demo."
          : exotelLive
            ? "Exotel can place real calls when numbers are allow-listed."
            : "Configure Exotel or use fake carrier for staging.",
    },
  ];

  return {
    ok: true,
    mode,
    generatedAt: now.toISOString(),
    features,
  };
}

export function getP3FeaturesCached(): P3FeaturesResponse {
  const now = Date.now();
  if (cache && now - cache.at < 5000) return cache.body;
  const body = buildP3Features(new Date(now));
  cache = { at: now, body };
  return body;
}

export function clearP3FeaturesCacheForTests(): void {
  cache = undefined;
}