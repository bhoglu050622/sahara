import { runScript, type EngineConfig } from "@/lib/conversation/engine";
import type { TranscriptLine } from "@/lib/types";

export type DemoReplayKind = "simulated" | "consented";

export interface DemoReplayManifest {
  version: 1;
  kind: DemoReplayKind;
  label: { hi: string; en: string };
  audioSrc: string;
  durationMs: number;
  scenario: string;
  persona: string;
  generatedAt?: string;
  consentSlot?: string;
  transcript: TranscriptLine[];
  endedWithRedFlag: boolean;
}

/** Rough speaking time — same heuristic as seeded sessions. */
export function replayLineDurationMs(speaker: "sahara" | "elder" | "system", text: string): number {
  if (speaker === "elder") return 2200;
  if (/^\w+\.\.\.$/.test(text)) return 1300;
  return 900 + text.length * 70;
}

const DEMO_REPLAY_ENGINE: EngineConfig = {
  salutation: "Papa ji",
  condition: "knee_pain",
  language: "hindi",
  locale: "hi",
  callTime: "07:30",
  quick: true,
  sessionDate: "2026-12-11",
  ledgerConsentGranted: true,
  familyName: "Rohit",
};

/** Utterance finals from `tools/call-sim/personas.ts` — chest-pain persona (demo STOP beat). */
export const CALL_SIM_CHEST_PAIN_SCRIPT = [
  "haan ji",
  "nahi",
  "nahi",
  "seene mein dard ho raha hai",
] as const;

/**
 * Builds L3 replay JSON from a call-sim utterance list (engine only — no gateway).
 * Replace `public/demo/replay-call.{json,mp3}` with a consented recording when available.
 */
export function buildSimulatedReplayManifest(
  script: readonly string[],
  meta: { persona: string; scenario: string },
): DemoReplayManifest {
  const { state, turns } = runScript(DEMO_REPLAY_ENGINE, [...script]);
  let at = 0;
  const transcript: TranscriptLine[] = turns.map((t) => {
    const speaker = t.speaker;
    const line: TranscriptLine = { speaker, text: t.text, alt: t.alt, at };
    if (speaker === "elder") line.via = "voice";
    at += replayLineDurationMs(speaker, t.text);
    return line;
  });
  const durationMs = Math.max(at + 400, 15_000);

  return {
    version: 1,
    kind: "simulated",
    label: {
      hi: "सिम्युलेटेड रीप्ले · Simulated replay",
      en: "Simulated replay · engine + call-sim script (not a phone recording)",
    },
    audioSrc: "/demo/replay-call.mp3",
    durationMs,
    scenario: meta.scenario,
    persona: meta.persona,
    consentSlot:
      "Drop consented assets at public/demo/replay-call.mp3 and public/demo/replay-call.json with kind: consented and written consent on file.",
    transcript,
    endedWithRedFlag: Boolean(state.redFlag),
  };
}

/** Index of the transcript line active at playback time `ms`. */
export function activeTranscriptIndexAt(lines: readonly TranscriptLine[], ms: number): number {
  if (!lines.length || ms < 0) return 0;
  let idx = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]!.at <= ms) idx = i;
    else break;
  }
  return idx;
}