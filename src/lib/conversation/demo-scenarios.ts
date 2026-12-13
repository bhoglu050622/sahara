import type { InputVia } from "@/lib/types";
import type { EngineEvent as ConvEvent } from "./engine";

export type DemoScenarioId = "happy-path" | "red-flag" | "high-pain" | "keypad-silence";

export interface DemoTurn {
  displayText: string;
  event: ConvEvent | { type: "silence" };
  via: InputVia;
  confidence?: number;
  pauseAfterSaharaMs?: number;
}

export interface DemoScenario {
  id: DemoScenarioId;
  title: string;
  titleHi: string;
  blurb: string;
  turns: DemoTurn[];
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "happy-path",
    title: "Happy Path",
    titleHi: "पूर्ण सत्र",
    blurb: "Papa ji says yes, does all 4 exercises, pain goes down — WhatsApp summary to family.",
    turns: [
      { displayText: "haan ji", event: { type: "utterance", text: "haan ji", confidence: 0.94 }, via: "tap", confidence: 0.94 },
      { displayText: "nahi", event: { type: "utterance", text: "nahi", confidence: 0.92 }, via: "tap" },
      { displayText: "nahi", event: { type: "utterance", text: "nahi", confidence: 0.92 }, via: "tap" },
      { displayText: "thoda", event: { type: "utterance", text: "thoda", confidence: 0.91 }, via: "tap", confidence: 0.91 },
      { displayText: "theek hai", event: { type: "utterance", text: "theek hai", confidence: 0.92 }, via: "tap" },
      { displayText: "haan", event: { type: "utterance", text: "haan", confidence: 0.9 }, via: "tap" },
      { displayText: "theek", event: { type: "utterance", text: "theek", confidence: 0.9 }, via: "tap" },
      { displayText: "koi dard nahi", event: { type: "utterance", text: "koi dard nahi", confidence: 0.88 }, via: "tap" },
      { displayText: "haan", event: { type: "utterance", text: "haan", confidence: 0.9 }, via: "tap" },
      { displayText: "kam", event: { type: "utterance", text: "kam", confidence: 0.93 }, via: "tap" },
      { displayText: "haan ji", event: { type: "utterance", text: "haan ji", confidence: 0.95 }, via: "tap" },
    ],
  },
  {
    id: "red-flag",
    title: "Red-Flag Stop",
    titleHi: "सुरक्षा रुकावट",
    blurb: "After exercise 1, elder says “chakkar” — instant stop + urgent WhatsApp + dashboard alert.",
    turns: [
      { displayText: "haan ji", event: { type: "utterance", text: "haan ji", confidence: 0.94 }, via: "tap" },
      { displayText: "nahi", event: { type: "utterance", text: "nahi", confidence: 0.92 }, via: "tap" },
      { displayText: "nahi", event: { type: "utterance", text: "nahi", confidence: 0.92 }, via: "tap" },
      { displayText: "thoda", event: { type: "utterance", text: "thoda", confidence: 0.9 }, via: "tap" },
      { displayText: "theek hai", event: { type: "utterance", text: "theek hai", confidence: 0.92 }, via: "tap" },
      { displayText: "chakkar aa raha hai", event: { type: "utterance", text: "chakkar aa raha hai", confidence: 0.96 }, via: "tap" },
    ],
  },
  {
    id: "high-pain",
    title: "High-Pain Gentle Routine",
    titleHi: "हल्की कसरत",
    blurb: "Bahut dard → Sahara switches to gentle breathing & stretching, then completes.",
    turns: [
      { displayText: "haan ji", event: { type: "utterance", text: "haan ji", confidence: 0.94 }, via: "tap" },
      { displayText: "nahi", event: { type: "utterance", text: "nahi", confidence: 0.92 }, via: "tap" },
      { displayText: "nahi", event: { type: "utterance", text: "nahi", confidence: 0.92 }, via: "tap" },
      { displayText: "aaj bahut dard hai", event: { type: "utterance", text: "aaj bahut dard hai", confidence: 0.93 }, via: "tap" },
      { displayText: "theek hai", event: { type: "utterance", text: "theek hai", confidence: 0.9 }, via: "tap" },
      { displayText: "theek", event: { type: "utterance", text: "theek", confidence: 0.9 }, via: "tap" },
      { displayText: "theek", event: { type: "utterance", text: "theek", confidence: 0.9 }, via: "tap" },
      { displayText: "theek", event: { type: "utterance", text: "theek", confidence: 0.9 }, via: "tap" },
      { displayText: "thoda", event: { type: "utterance", text: "thoda", confidence: 0.9 }, via: "tap" },
      { displayText: "haan", event: { type: "utterance", text: "haan", confidence: 0.92 }, via: "tap" },
    ],
  },
  {
    id: "keypad-silence",
    title: "Keypad Fallback + Silence",
    titleHi: "कीपैड + खामोशी",
    blurb: "Two unclear replies → keypad takes over; one 8s silence → “aap wahan hain?”; still completes.",
    turns: [
      { displayText: "hmm", event: { type: "utterance", text: "hmm kya", confidence: 0.9 }, via: "typed", confidence: 0.28 },
      { displayText: "arey", event: { type: "utterance", text: "arey", confidence: 0.9 }, via: "typed", confidence: 0.25 },
      { displayText: "Keypad 1 (haan)", event: { type: "keypad", key: "1" }, via: "keypad" },
      { displayText: "Keypad 2 (gate no)", event: { type: "keypad", key: "2" }, via: "keypad" },
      { displayText: "Keypad 2 (gate no)", event: { type: "keypad", key: "2" }, via: "keypad" },
      { displayText: "Keypad 2 (thoda)", event: { type: "keypad", key: "2" }, via: "keypad" },
      { displayText: "Keypad 1 (theek)", event: { type: "keypad", key: "1" }, via: "keypad" },
      { displayText: "theek hai", event: { type: "utterance", text: "theek hai", confidence: 0.9 }, via: "tap" },
      { displayText: "Keypad 1 (theek)", event: { type: "keypad", key: "1" }, via: "keypad" },
      { displayText: "[8s silence]", event: { type: "silence" }, via: "typed", pauseAfterSaharaMs: 400 },
      { displayText: "Keypad 1 (theek)", event: { type: "keypad", key: "1" }, via: "keypad" },
      { displayText: "Keypad 1 (kam)", event: { type: "keypad", key: "1" }, via: "keypad" },
      { displayText: "Keypad 1 (haan)", event: { type: "keypad", key: "1" }, via: "keypad" },
    ],
  },
];

export function scenarioById(id: string): DemoScenario | undefined {
  return DEMO_SCENARIOS.find((s) => s.id === id);
}