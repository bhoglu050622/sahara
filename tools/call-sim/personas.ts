import type { SttScriptLine } from "../../services/voice-gateway/src/stt/types";

const GATE: string[] = ["nahi", "nahi"];

/** Golden Hindi morning — matches `tests/call-screen.test.ts` L2 script. */
export const HI_GOLDEN_UTTERANCES = [
  "haan ji",
  ...GATE,
  "thoda",
  "theek hai",
  "haan",
  "theek",
  "koi dard nahi",
  "kam",
  "haan",
] as const;

function finals(lines: readonly string[], startMs = 400, gapMs = 700): SttScriptLine[] {
  const out: SttScriptLine[] = [];
  lines.forEach((final, i) => {
    out.push({ atMs: startMs + i * gapMs, final });
  });
  return out;
}

/** Ten personas for offline gateway bake (stub STT). */
export function personaSttScript(persona: string): SttScriptLine[] {
  switch (persona) {
    case "hi":
    case "happy":
      return finals(HI_GOLDEN_UTTERANCES);
    case "pa":
      return finals(["sat sri akal ji", "haan ji", "nahi", "nahi"], 400, 550);
    case "interrupter":
      return [
        { atMs: 400, final: "haan ji" },
        { atMs: 1100, final: "nahi" },
        { atMs: 1800, final: "nahi" },
        { atMs: 2500, interim: "ruko" },
        { atMs: 2800, final: "ruko ruko chakkar aa raha hai" },
      ];
    case "hangup-mid":
      return finals(["haan ji", ...GATE, "thoda"], 400, 600).slice(0, 4);
    case "mumbler":
      return finals(["haan ji", ...GATE, "umm thoda", "theek"], 500, 800);
    case "silent":
      return [];
    case "tv-noise":
      return finals(["haan ji", ...GATE, "thoda", "theek hai"], 400, 650);
    case "code-switch":
      return finals(["yes ji", ...GATE, "thoda", "okay", "haan", "theek", "no pain", "kam", "haan"]);
    case "wrong-person":
      return [{ atMs: 400, final: "kaun bol raha hai" }, { atMs: 1200, final: "nahi nahi galat number" }];
    case "keypad-only":
      return finals(["haan ji", ...GATE], 400, 700);
    case "chest-pain":
      return [
        { atMs: 400, final: "haan ji" },
        { atMs: 1100, final: "nahi" },
        { atMs: 1800, final: "nahi" },
        { atMs: 2500, final: "seene mein dard ho raha hai" },
      ];
    default:
      return finals(HI_GOLDEN_UTTERANCES);
  }
}

export const PERSONA_IDS = [
  "hi",
  "happy",
  "interrupter",
  "hangup-mid",
  "mumbler",
  "silent",
  "tv-noise",
  "code-switch",
  "wrong-person",
  "keypad-only",
] as const;