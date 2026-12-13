import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { probeSarvamApi, resetSarvamProbeCache } from "@/lib/demo/sarvam-probe";

const respond = (status: number) =>
  vi.fn(async () => ({ ok: status >= 200 && status < 300, status, json: async () => ({}) }));

describe("probeSarvamApi (no-spend auth check)", () => {
  beforeEach(() => resetSarvamProbeCache());
  afterEach(() => vi.unstubAllGlobals());

  it("fails closed without a key and never calls fetch", async () => {
    const f = respond(400);
    vi.stubGlobal("fetch", f);
    const r = await probeSarvamApi("");
    expect(r.ok).toBe(false);
    expect(r.detail).toMatch(/missing/i);
    expect(f).not.toHaveBeenCalled();
  });

  it("treats 400 on an empty TTS request as key accepted (nothing synthesised)", async () => {
    const f = respond(400);
    vi.stubGlobal("fetch", f);
    const r = await probeSarvamApi("test-key");
    expect(r.ok).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.sarvam.ai/text-to-speech");
    expect(JSON.parse(String(init.body)).inputs).toEqual([]);
  });

  it("reports a rejected key on 403 and exhausted credit on 402", async () => {
    vi.stubGlobal("fetch", respond(403));
    expect((await probeSarvamApi("bad")).detail).toMatch(/rejected.*403/);
    resetSarvamProbeCache();
    vi.stubGlobal("fetch", respond(402));
    expect((await probeSarvamApi("empty")).ok).toBe(false);
  });

  it("caches the answer for a minute", async () => {
    const f = respond(400);
    vi.stubGlobal("fetch", f);
    await probeSarvamApi("k");
    await probeSarvamApi("k");
    expect(f).toHaveBeenCalledTimes(1);
  });
});
