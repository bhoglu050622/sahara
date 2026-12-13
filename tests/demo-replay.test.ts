import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  activeTranscriptIndexAt,
  buildSimulatedReplayManifest,
  CALL_SIM_CHEST_PAIN_SCRIPT,
  type DemoReplayManifest,
} from "@/lib/demo/replay-call";

describe("L3 demo replay", () => {
  it("builds simulated manifest from call-sim chest-pain persona with red flag end", () => {
    const m = buildSimulatedReplayManifest(CALL_SIM_CHEST_PAIN_SCRIPT, {
      persona: "chest-pain",
      scenario: "red-flag-stop",
    });
    expect(m.kind).toBe("simulated");
    expect(m.label.hi).toContain("सिम्युलेटेड");
    expect(m.endedWithRedFlag).toBe(true);
    const elderPain = m.transcript.find((l) => l.speaker === "elder" && l.text.includes("seene mein dard"));
    expect(elderPain).toBeTruthy();
    expect(m.durationMs).toBeGreaterThan(elderPain!.at);
  });

  it("syncs transcript highlight index to elapsed ms", () => {
    const m = buildSimulatedReplayManifest(CALL_SIM_CHEST_PAIN_SCRIPT, {
      persona: "chest-pain",
      scenario: "red-flag-stop",
    });
    const lines = m.transcript;
    expect(activeTranscriptIndexAt(lines, 0)).toBe(0);
    const mid = lines[Math.floor(lines.length / 2)]!.at;
    expect(activeTranscriptIndexAt(lines, mid)).toBeGreaterThan(0);
    expect(activeTranscriptIndexAt(lines, m.durationMs)).toBe(lines.length - 1);
  });

  it("committed replay-call.json matches schema and simulated label", () => {
    const raw = readFileSync(join(process.cwd(), "public/demo/replay-call.json"), "utf8");
    const m = JSON.parse(raw) as DemoReplayManifest;
    expect(m.version).toBe(1);
    expect(m.kind).toBe("simulated");
    expect(m.audioSrc).toBe("/demo/replay-call.mp3");
    expect(m.label.hi).toMatch(/सिम्युलेटेड रीप्ले/);
    expect(m.transcript.length).toBeGreaterThan(5);
    m.transcript.forEach((l) => {
      expect(typeof l.at).toBe("number");
      expect(l.text.length).toBeGreaterThan(0);
    });
  });
});