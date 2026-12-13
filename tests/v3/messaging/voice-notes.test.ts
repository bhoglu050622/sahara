import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { replaceStore } from "@/lib/server/store";
import { applyV3Seed } from "@/v3/core/seed-v3";
import { saveVoiceNote } from "@/v3/messaging/voice-notes";
import { DEMO_IDS } from "@/lib/auth/constants";

const tmp = path.join(os.tmpdir(), `sahara-d-vn-${process.pid}`);

describe("voice note validation", () => {
  beforeEach(() => {
    process.env.DATA_DIR = tmp;
    fs.mkdirSync(tmp, { recursive: true });
    replaceStore(applyV3Seed(buildSeedData()));
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it("rejects oversize audio", async () => {
    const big = Buffer.alloc(1_000_001);
    await expect(
      saveVoiceNote({
        elderId: DEMO_IDS.elder,
        from: "Rohit",
        buffer: big,
        mime: "audio/webm",
        durationSec: 5,
      }),
    ).rejects.toThrow(/too_large/);
  });

  it("rejects unsupported mime", async () => {
    await expect(
      saveVoiceNote({
        elderId: DEMO_IDS.elder,
        from: "Rohit",
        buffer: Buffer.from("x"),
        mime: "audio/flac",
        durationSec: 5,
      }),
    ).rejects.toThrow(/unsupported_mime/);
  });

  it("accepts small webm", async () => {
    const note = await saveVoiceNote({
      elderId: DEMO_IDS.elder,
      from: "Rohit",
      buffer: Buffer.from("webm-bytes"),
      mime: "audio/webm",
      durationSec: 5,
    });
    expect(note.id).toBeTruthy();
    expect(note.playable).toContain("browser");
  });
});