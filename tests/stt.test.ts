import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { releaseMic, startStt } from "@/lib/client/stt";

class FakeRec {
  static instances: FakeRec[] = [];
  lang = "";
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  started = false;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  onaudiostart: (() => void) | null = null;
  constructor() {
    FakeRec.instances.push(this);
  }
  start() {
    this.started = true;
  }
  stop() {
    this.onend?.();
  }
  abort() {
    this.onend?.();
  }
  emitFinal(text: string) {
    const res = Object.assign([{ transcript: text, confidence: 0.9 }], { isFinal: true });
    this.onresult?.({ resultIndex: 0, results: [res] });
  }
}

describe("startStt", () => {
  beforeEach(() => {
    FakeRec.instances = [];
    vi.stubGlobal("window", { webkitSpeechRecognition: FakeRec });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("starts a one-shot hi-IN recognizer with interim results inside the call", () => {
    const onFinal = vi.fn();
    const onEnd = vi.fn();
    startStt({ onFinal, onEnd }, "hi-IN");
    const rec = FakeRec.instances[0];
    expect(rec.started).toBe(true);
    expect(rec.lang).toBe("hi-IN");
    expect(rec.continuous).toBe(false);
    expect(rec.interimResults).toBe(true);
    rec.emitFinal("हाँ");
    rec.onend?.();
    expect(onFinal).toHaveBeenCalledWith(expect.objectContaining({ text: "हाँ" }));
    expect(onEnd).toHaveBeenCalledWith({ gotFinal: true, lang: "hi-IN" });
  });

  it("falls back to en-IN when hi-IN is not supported", () => {
    const onError = vi.fn();
    const onLangFallback = vi.fn();
    startStt({ onFinal: vi.fn(), onError, onLangFallback }, "hi-IN", "en-IN");
    const first = FakeRec.instances[0];
    first.onerror?.({ error: "language-not-supported" });
    first.onend?.();
    expect(onLangFallback).toHaveBeenCalledWith("hi-IN", "en-IN");
    expect(onError).not.toHaveBeenCalled();
    expect(FakeRec.instances[1].lang).toBe("en-IN");
    expect(FakeRec.instances[1].started).toBe(true);
  });

  it("reports the exact error code", () => {
    const onError = vi.fn();
    startStt({ onFinal: vi.fn(), onError }, "hi-IN");
    FakeRec.instances[0].onerror?.({ error: "audio-capture" });
    expect(onError).toHaveBeenCalledWith("audio-capture", "hi-IN");
  });

  it("abort drops the end callback", () => {
    const onEnd = vi.fn();
    const s = startStt({ onFinal: vi.fn(), onEnd }, "hi-IN");
    s.abort();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("reports unsupported when the browser has no recognizer", async () => {
    vi.stubGlobal("window", {});
    const onError = vi.fn();
    startStt({ onFinal: vi.fn(), onError }, "hi-IN");
    await Promise.resolve();
    expect(onError).toHaveBeenCalledWith("unsupported", "hi-IN");
  });

  it("releaseMic is safe with nothing open", () => {
    expect(() => releaseMic()).not.toThrow();
  });
});
