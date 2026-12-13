import { SAHARA_LIVE_SYSTEM_PROMPT } from "./system-prompt";
import { SAHARA_LIVE_TOOLS } from "./tools";

/** Lowest-latency first (measured 13 Dec 2026: 4-live ~0.4-0.6 s first audio, 3.8-live ~0.8 s). */
export const LIVE_MODELS = ["gemini-4-live", "gemini-3.8-live"] as const;
export type LiveModel = (typeof LIVE_MODELS)[number];
export const LIVE_VOICE = "Aoede";
export const LIVE_SESSION_CAP_MS = 10 * 60_000;
export const LIVE_FIRST_AUDIO_TIMEOUT_MS = 2_000;
export const LIVE_MAX_RESUMES = 3;
export const LIVE_RESUME_WINDOW_MS = 5_000;
/** Posture coaching needs ~0.5 fps: fewer, smaller frames keep context, quota and uplink small (venue Wi-Fi). */
export const LIVE_FRAME_INTERVAL_MS = 2_000;
export const LIVE_FRAME_W = 448;
export const LIVE_FRAME_H = 252;
export const LIVE_FRAME_QUALITY = 0.55;
export const LIVE_INPUT_RATE = 16_000;
export const LIVE_OUTPUT_RATE = 24_000;
/** Text fallback brain. Measured 13 Dec 2026: gemini-3.5-flash-lite (minimal thinking) ~0.5 s vs gemini-3.8-flash 26-33 s. */
export const COACH_TEXT_MODEL = "gemini-3.5-flash-lite";
export const COACH_TEXT_THINKING = { thinkingLevel: "minimal" } as const;

export const LIVE_WS_BASE =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained";

export function isLiveModel(v: unknown): v is LiveModel {
  return typeof v === "string" && (LIVE_MODELS as readonly string[]).includes(v);
}

/** Fields locked into the ephemeral token server-side (model, voice, persona, tools). */
export function lockedLiveSetup(model: LiveModel, opts: { lean?: boolean } = {}) {
  const lean = opts.lean !== false;
  return {
    model: "models/" + model,
    generationConfig: {
      responseModalities: ["AUDIO"],
      temperature: 0.6,
      // No pre-speech thinking: measured 60-90 thought tokens per spoken turn before first audio.
      ...(lean ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: LIVE_VOICE } } },
    },
    systemInstruction: { parts: [{ text: SAHARA_LIVE_SYSTEM_PROMPT }] },
    tools: SAHARA_LIVE_TOOLS,
  };
}

/** Full client setup message (locked fields are repeated; resumption handle is per-connection). */
export function clientLiveSetup(model: LiveModel, resumeHandle?: string | null) {
  return {
    setup: {
      ...lockedLiveSetup(model),
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      contextWindowCompression: { slidingWindow: {} },
      sessionResumption: resumeHandle ? { handle: resumeHandle } : {},
      realtimeInputConfig: {
        automaticActivityDetection: {
          disabled: false,
          startOfSpeechSensitivity: "START_SENSITIVITY_HIGH",
          endOfSpeechSensitivity: "END_SENSITIVITY_HIGH",
          prefixPaddingMs: 120,
          silenceDurationMs: 500,
        },
        activityHandling: "START_OF_ACTIVITY_INTERRUPTS",
      },
    },
  };
}
