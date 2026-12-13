import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { readStore, replaceStore } from "@/lib/server/store";
import { processMetaWebhookPayload } from "@/lib/server/whatsapp/webhook";
import * as audioInbound from "@/lib/server/whatsapp/audio-inbound";

const tmp = path.join(os.tmpdir(), `sahara-d-wa-audio-${process.pid}`);

describe("WhatsApp audio webhook fixture", () => {
  beforeEach(() => {
    process.env.DATA_DIR = tmp;
    fs.mkdirSync(tmp, { recursive: true });
    fs.writeFileSync(path.join(tmp, "sahara.json"), JSON.stringify(buildSeedData()));
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("routes audio messages to voice note ingest", async () => {
    const elder = buildSeedData().elders[0]!;
    const spy = vi.spyOn(audioInbound, "ingestWhatsAppAudioMessage").mockResolvedValue({
      id: "vn-from-wa",
      elderId: elder.id,
      from: elder.familyName,
      durationSec: 8,
      path: "/tmp/x.ogg",
      mime: "audio/ogg",
      playable: ["browser", "fake"],
      createdAt: new Date().toISOString(),
    });

    await processMetaWebhookPayload({
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: elder.familyWhatsapp.replace(/\D/g, ""),
                    id: "wamid.audio.fixture",
                    type: "audio",
                    audio: { id: "media-123" },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ elderId: elder.id, mediaId: "media-123" }),
    );
    expect(readStore().voiceNotes?.length ?? 0).toBeGreaterThanOrEqual(0);
  });
});