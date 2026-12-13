import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isLegacyNameClip } from "@/v4/video/legacy-clips";

const RERENDERED = [
  "gentle.user_stop",
  "greeting.open",
  "response.gate_skip_rest",
  "response.reschedule_half",
  "session.complete",
  "silence.are_you_there",
  "silence.goodbye",
];

describe("Papa ji clips re-rendered with live Sarvam", () => {
  it.each(["hi", "pa"] as const)("%s manifest has no legacyName entries and audio exists", (lang) => {
    const dir = join(process.cwd(), "public/clips", lang);
    const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
    for (const id of RERENDERED) {
      const entry = manifest.entries[id];
      expect(entry, id).toBeDefined();
      expect(entry.legacyName, id).toBeUndefined();
      expect(entry.spoken, id).not.toMatch(/taya|ताया|ਤਾਇਆ|\{\w+\}/i);
      expect(existsSync(join(dir, entry.mp3)), id).toBe(true);
      expect(statSync(join(dir, entry.mp3)).size, id).toBeGreaterThan(1000);
      expect(isLegacyNameClip(id), id).toBe(false);
    }
  });

  it("salutation says Papa ji in both locales", () => {
    const hi = JSON.parse(readFileSync(join(process.cwd(), "public/clips/hi/manifest.json"), "utf8"));
    const pa = JSON.parse(readFileSync(join(process.cwd(), "public/clips/pa/manifest.json"), "utf8"));
    expect(hi.entries["greeting.open"].spoken).toContain("पापा जी");
    expect(pa.entries["greeting.open"].spoken).toContain("ਪਾਪਾ ਜੀ");
  });
});
