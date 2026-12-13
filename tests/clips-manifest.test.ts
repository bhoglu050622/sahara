import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LOCALES, masterPromptIds } from "@/lib/content";
import { clipsDir, loadClipManifest } from "../services/voice-gateway/src/tts/clips";

const HERO = ["hi", "hi-Latn", "en-IN", "pa"] as const;

describe("pre-rendered clips (WP-14)", () => {
  it("manifest covers every prompt id for hero locales", () => {
    const ids = masterPromptIds();
    for (const locale of HERO) {
      const m = loadClipManifest(locale);
      expect(m, `missing manifest for ${locale}`).not.toBeNull();
      for (const id of ids) {
        expect(m!.entries[id], `${locale} missing ${id}`).toBeTruthy();
      }
    }
  });

  it("ships mp3 and ulaw bytes for hero prompt clips", () => {
    const sample = masterPromptIds()[0];
    for (const locale of HERO) {
      const m = loadClipManifest(locale)!;
      const mp3 = path.join(clipsDir(locale), m.entries[sample]!.mp3);
      const ulaw = path.join(clipsDir(locale), m.entries[sample]!.ulaw);
      expect(fs.statSync(mp3).size).toBeGreaterThan(4);
      expect(fs.statSync(ulaw).size).toBeGreaterThan(4);
    }
  });

  it("has draft manifests for non-hero locales", () => {
    const ids = masterPromptIds();
    for (const locale of LOCALES) {
      if ((HERO as readonly string[]).includes(locale)) continue;
      const m = loadClipManifest(locale);
      expect(m?.entries && Object.keys(m.entries).length).toBe(ids.length);
    }
  });
});