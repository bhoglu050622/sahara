import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Locale } from "@/lib/content/locales";

describe("synthesizeDynamicLine format selection", () => {
  let tmpCwd: string;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    tmpCwd = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-bulbul-"));
    process.chdir(tmpCwd);
    fs.mkdirSync(path.join(tmpCwd, "content", "hi"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpCwd, "content", "hi", "voices.json"),
      JSON.stringify({
        locale: "hi",
        azure: { voice: "hi-IN-SwaraNeural", rate: "-5%" },
        bulbul: { model: "bulbul:v4-flash", language_code: "hi-IN", speaker: "roopa_hi_companion" },
        sarvam: { language_code: "hi-IN", mode: "transcribe", stream_type: "fast" },
      }),
    );
    fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { output_audio_codec?: string };
      const codec = body.output_audio_codec ?? "mp3";
      return new Response(JSON.stringify({ audios: [Buffer.from(`fake-${codec}`).toString("base64")] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    process.env.SARVAM_API_KEY = "test-key";
    delete process.env.AZURE_SPEECH_KEY;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.SARVAM_API_KEY;
    process.chdir(path.dirname(tmpCwd));
    fs.rmSync(tmpCwd, { recursive: true, force: true });
  });

  it("requests only μ-law for telephony format", async () => {
    const { synthesizeDynamicLine } = await import("../src/tts/bulbul");
    const out = await synthesizeDynamicLine("hi" as Locale, "नमस्ते Papa ji", { format: "ulaw" });
    expect(out.ulaw.length).toBeGreaterThan(0);
    expect(out.mp3.length).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as { output_audio_codec: string };
    expect(body.output_audio_codec).toBe("mulaw");
  });

  it("requests only mp3 for browser format", async () => {
    const { synthesizeDynamicLine } = await import("../src/tts/bulbul");
    const out = await synthesizeDynamicLine("hi" as Locale, "hello Rohit", { format: "mp3" });
    expect(out.mp3.length).toBeGreaterThan(0);
    expect(out.ulaw.length).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as { output_audio_codec: string };
    expect(body.output_audio_codec).toBe("mp3");
  });

  it("falls back to Azure when Bulbul fails", async () => {
    fetchMock.mockImplementation(async () => new Response("nope", { status: 503 }));
    process.env.AZURE_SPEECH_KEY = "azure-test";
    const azureSynth = vi.fn(async () => ({ mp3: Buffer.from("mp3"), ulaw: Buffer.from("ulaw") }));
    const { synthesizeDynamicLine } = await import("../src/tts/bulbul");
    const out = await synthesizeDynamicLine("hi" as Locale, "fallback line", { format: "ulaw", azureSynth });
    expect(out.ulaw.toString()).toBe("ulaw");
    expect(azureSynth).toHaveBeenCalledOnce();
  });
});