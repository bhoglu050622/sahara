import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetWebTtsSpendForTests } from "@/lib/server/sarvam-spend";
import { synthesize } from "@/lib/server/tts";

vi.mock("msedge-tts", async () => {
  const { EventEmitter } = await import("node:events");
  return {
    OUTPUT_FORMAT: { AUDIO_24KHZ_48KBITRATE_MONO_MP3: "mp3" },
    MsEdgeTTS: class {
      async setMetadata() {}
      toStream() {
        const audioStream = new EventEmitter();
        queueMicrotask(() => {
          audioStream.emit("data", Buffer.alloc(600, 1));
          audioStream.emit("end");
        });
        return { audioStream };
      }
      close() {}
    },
  };
});

describe("/api tts synthesize", () => {
  beforeEach(() => {
    resetWebTtsSpendForTests();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.includes("sarvam.ai")) {
          return new Response(JSON.stringify({ audios: [Buffer.from("fake-mp3-bytes-xx").toString("base64")] }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        }
        throw new Error(`unexpected fetch ${url}`);
      }),
    );
    process.env.SARVAM_API_KEY = "test-key";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.SARVAM_API_KEY;
  });

  it("uses Bulbul when Sarvam returns audio", async () => {
    const buf = await synthesize("नमस्ते", "hi", "hi");
    expect(buf.length).toBeGreaterThan(10);
    expect(fetch).toHaveBeenCalled();
  });

  it("falls back to msedge when Bulbul fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.includes("sarvam.ai")) return new Response("err", { status: 503 });
        throw new Error(`unexpected fetch ${url}`);
      }),
    );
    const buf = await synthesize("hello", "en", "en-IN");
    expect(buf.length).toBeGreaterThan(500);
  });
});