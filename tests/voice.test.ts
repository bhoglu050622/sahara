import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaharaVoice, speechSynthesisSupported } from "@/lib/client/voice";

describe("SaharaVoice", () => {
  const speakCalls: string[] = [];
  let voices: SpeechSynthesisVoice[];

  beforeEach(() => {
    speakCalls.length = 0;
    voices = [
      { name: "Google हिन्दी", lang: "hi-IN", default: false, localService: true, voiceURI: "hi" } as SpeechSynthesisVoice,
    ];
    const Utterance = class {
      text = "";
      lang = "";
      rate = 1;
      pitch = 1;
      volume = 1;
      voice: SpeechSynthesisVoice | null = null;
      onend: ((e: SpeechSynthesisEvent) => void) | null = null;
      onerror: ((e: SpeechSynthesisErrorEvent) => void) | null = null;
    };
    const speechSynthesis = {
      getVoices: () => voices,
      speak: (u: InstanceType<typeof Utterance>) => {
        speakCalls.push(u.text);
        queueMicrotask(() => u.onend?.(new Event("end") as SpeechSynthesisEvent));
      },
      cancel: vi.fn(),
      resume: vi.fn(),
      addEventListener: vi.fn(),
    };
    vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
    vi.stubGlobal("window", { speechSynthesis });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("detects speech synthesis in test harness", () => {
    expect(speechSynthesisSupported()).toBe(true);
  });

  it("speaks Devanagari when a Hindi voice is available", async () => {
    const voice = new SaharaVoice();
    voice.muted = false;
    await voice.speak({ speak: "नमस्ते", text: "Namaste" });
    expect(speakCalls).toEqual(["नमस्ते"]);
  });

  it("falls back to Roman text when muted", async () => {
    const voice = new SaharaVoice();
    voice.muted = true;
    voice.simulatedPace = 0.01;
    await voice.speak({ speak: "नमस्ते", text: "Namaste" });
    expect(speakCalls).toEqual([]);
  });

  it("uses speak text fallback when speak field is blank", async () => {
    const voice = new SaharaVoice();
    voice.muted = false;
    await voice.speak({ speak: "   ", text: "Namaste ji" });
    expect(speakCalls).toEqual(["Namaste ji"]);
  });
});