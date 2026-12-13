import { EventEmitter } from "node:events";
import { describe, expect, it, vi } from "vitest";
import { MulawToPcm16k, Pcm24kToMulaw8k } from "../src/audio/live-resample";
import { mulawToPcm16, pcm16ToMulaw } from "../src/audio/mulaw";
import {
  GeminiLivePhoneBridge,
  LIVE_PHONE_MODELS,
  buildLiveSetup,
  geminiLiveConfigured,
  geminiLiveForced,
  livePhoneModels,
  type LiveWsLike,
} from "../src/live/gemini-live-phone";
import { VoiceProviderController } from "../src/live/voice-controller";
import { SarvamStt, type SarvamWsLike } from "../src/stt/sarvam";
import { buildPhoneLivePrompt } from "../src/live/phone-prompt";
import type { CarrierPort, PlayPayload } from "../src/carriers/types";

function sine(n: number, rate: number, hz: number, amp = 8000): Int16Array {
  const out = new Int16Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.round(amp * Math.sin((2 * Math.PI * hz * i) / rate));
  return out;
}
function toBytes(p: Int16Array): Uint8Array {
  return new Uint8Array(p.buffer, p.byteOffset, p.byteLength);
}

class FakeCarrier implements CarrierPort {
  plays: PlayPayload[] = [];
  clears = 0;
  hungUp = false;
  play(p: PlayPayload) {
    this.plays.push(p);
  }
  clearAudio() {
    this.clears += 1;
  }
  hangup() {
    this.hungUp = true;
  }
}

/** Scriptable stand-in for the Gemini Live socket. */
class FakeLiveWs extends EventEmitter {
  readyState = 0;
  sent: Record<string, unknown>[] = [];
  constructor(private readonly behaviour: "ok" | "close" | "silent") {
    super();
    queueMicrotask(() => {
      if (behaviour === "close") {
        this.readyState = 3;
        this.emit("close", 1008, "bad model");
        return;
      }
      this.readyState = 1;
      this.emit("open");
    });
  }
  send(data: string) {
    const m = JSON.parse(data) as Record<string, unknown>;
    this.sent.push(m);
    if (m.setup && this.behaviour === "ok") queueMicrotask(() => this.emit("message", JSON.stringify({ setupComplete: {} })));
  }
  close() {
    this.readyState = 3;
  }
  serverMsg(m: unknown) {
    this.emit("message", JSON.stringify(m));
  }
}

describe("live resamplers", () => {
  it("8 kHz μ-law → 16 kHz PCM doubles the sample count and keeps the tone", () => {
    const ulaw = pcm16ToMulaw(sine(160, 8000, 400));
    const up = new MulawToPcm16k().convert(ulaw);
    expect(up.length).toBe(320);
    const back = mulawToPcm16(ulaw);
    expect(up[1]).toBe(back[0]);
    expect(Math.max(...up)).toBeGreaterThan(6000);
  });

  it("24 kHz PCM → 8 kHz μ-law is 1/3 length and chunk-boundary safe (odd byte splits)", () => {
    const pcm24 = sine(2400, 24000, 440);
    const bytes = toBytes(pcm24);
    const whole = new Pcm24kToMulaw8k().convertBytes(bytes);
    const chunked = new Pcm24kToMulaw8k();
    const parts: Uint8Array[] = [];
    for (let i = 0; i < bytes.length; i += 333) parts.push(chunked.convertBytes(bytes.subarray(i, i + 333)));
    const joined = Buffer.concat(parts.map((p) => Buffer.from(p)));
    expect(whole.length).toBeGreaterThan(780);
    expect(Math.abs(whole.length - 800)).toBeLessThan(8);
    expect(Buffer.from(whole).equals(joined)).toBe(true);
    const pcm8 = mulawToPcm16(whole.subarray(40));
    expect(Math.max(...pcm8)).toBeGreaterThan(6000);
  });

  it("attenuates content above the 8 kHz Nyquist (no aliasing)", () => {
    const out = mulawToPcm16(new Pcm24kToMulaw8k().convertBytes(toBytes(sine(4800, 24000, 7000))).subarray(20));
    expect(Math.max(...out.map(Math.abs))).toBeLessThan(2500);
  });
});

describe("Gemini Live config", () => {
  it("uses real verified models and env toggles", () => {
    expect(LIVE_PHONE_MODELS[0]).toBe("gemini-4-live");
    expect(livePhoneModels({ GEMINI_LIVE_PHONE_MODEL: "models/gemini-3.8-live, gemini-4-live" })).toEqual(["gemini-3.8-live", "gemini-4-live"]);
    expect(geminiLiveConfigured({})).toBe(false);
    expect(geminiLiveConfigured({ GEMINI_API_KEY: "x" })).toBe(true);
    expect(geminiLiveForced({ SAHARA_VOICE_PROVIDER: "gemini-live" })).toBe(true);
    expect(geminiLiveForced({ SAHARA_VOICE_PROVIDER: "Gemini_Live" })).toBe(true);
    expect(geminiLiveForced({ SAHARA_VOICE_PROVIDER: "sarvam" })).toBe(false);
    expect(geminiLiveForced({})).toBe(false);
  });
  it("setup carries the persona, tools and audio output", () => {
    const s = buildLiveSetup("gemini-4-live", buildPhoneLivePrompt({ name: "Shyam", salutation: "Papa ji" })).setup;
    expect(s.model).toBe("models/gemini-4-live");
    expect(s.generationConfig.responseModalities).toEqual(["AUDIO"]);
    expect(JSON.stringify(s.systemInstruction)).toMatch(/Tamil.*Odia/);
    expect(JSON.stringify(s.systemInstruction)).toMatch(/switch instantly/);
  });
});

describe("GeminiLivePhoneBridge", () => {
  function mk(behaviours: ("ok" | "close" | "silent")[]) {
    const carrier = new FakeCarrier();
    const sockets: FakeLiveWs[] = [];
    const bridge = new GeminiLivePhoneBridge({
      carrier,
      apiKey: "test-key",
      models: ["m1", "m2", "m3"],
      log: () => undefined,
      wsFactory: () => {
        const ws = new FakeLiveWs(behaviours[sockets.length] ?? "ok");
        sockets.push(ws);
        return ws as unknown as LiveWsLike;
      },
    });
    return { carrier, sockets, bridge };
  }

  it("falls through to the next model when one is rejected", async () => {
    const { bridge, sockets } = mk(["close", "ok"]);
    expect(await bridge.connect()).toBe("m2");
    expect(sockets).toHaveLength(2);
    expect((sockets[1]!.sent[0]!.setup as { model: string }).model).toBe("models/m2");
  });

  it("rejects when no key is set", async () => {
    const b = new GeminiLivePhoneBridge({ carrier: new FakeCarrier(), apiKey: "", wsFactory: () => new FakeLiveWs("ok") as unknown as LiveWsLike });
    const prev = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const b2 = new GeminiLivePhoneBridge({ carrier: new FakeCarrier(), wsFactory: () => new FakeLiveWs("ok") as unknown as LiveWsLike });
    await expect(b2.connect()).rejects.toThrow(/no_key/);
    await expect(b.connect()).rejects.toThrow(/no_key/);
    if (prev) process.env.GEMINI_API_KEY = prev;
  });

  it("streams caller audio up (16 kHz) and model audio down as μ-law chunks, with barge-in", async () => {
    const { bridge, sockets, carrier } = mk(["ok"]);
    await bridge.connect();
    const ws = sockets[0]!;
    // 20 ms frames: 160 bytes each, batched to 40 ms uploads
    for (let i = 0; i < 4; i++) bridge.pushMulaw(new Uint8Array(160).fill(0xff));
    const audioMsgs = ws.sent.filter((m) => m.realtimeInput);
    expect(audioMsgs.length).toBe(2);
    const a = (audioMsgs[0]!.realtimeInput as { audio: { mimeType: string; data: string } }).audio;
    expect(a.mimeType).toBe("audio/pcm;rate=16000");
    expect(Buffer.from(a.data, "base64").length).toBe(1280); // 40 ms = 320 μ-law bytes = 640 samples @16 kHz = 1280 bytes
  });

  it("converts model PCM24k to μ-law, flushes at turn end, and clears audio on interruption", async () => {
    const { bridge, sockets, carrier } = mk(["ok"]);
    await bridge.connect();
    const ws = sockets[0]!;
    const b64 = (n: number) => Buffer.from(toBytes(sine(n, 24000, 300))).toString("base64");
    const audio = (n: number) => ({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data: b64(n) } }] } } });
    ws.serverMsg(audio(1200)); // 400 μ-law bytes: below the 80 ms first-flush threshold
    expect(carrier.plays.length).toBe(0);
    ws.serverMsg(audio(1200)); // 800 bytes: first chunk leaves
    expect(carrier.plays.length).toBe(1);
    const first = carrier.plays[0]!;
    expect(first.kind).toBe("pcm");
    if (first.kind === "pcm") {
      expect(first.encoding).toBe("mulaw8k");
      expect(first.payload.length).toBeGreaterThan(600);
    }
    ws.serverMsg(audio(600));
    ws.serverMsg({ serverContent: { turnComplete: true } }); // remainder flushed
    expect(carrier.plays.length).toBe(2);
    ws.serverMsg(audio(600));
    ws.serverMsg({ serverContent: { interrupted: true } }); // barge-in drops the buffered tail
    expect(carrier.clears).toBe(1);
    ws.serverMsg({ serverContent: { turnComplete: true } });
    expect(carrier.plays.length).toBe(2);
  });

  it("tool calls are acknowledged and surfaced; end_session fires after the turn completes", async () => {
    const onToolCalls = vi.fn();
    const onEnd = vi.fn();
    const carrier = new FakeCarrier();
    const ws = new FakeLiveWs("ok");
    const bridge = new GeminiLivePhoneBridge({
      carrier,
      apiKey: "k",
      models: ["m1"],
      log: () => undefined,
      wsFactory: () => ws as unknown as LiveWsLike,
      events: { onToolCalls, onEndRequested: onEnd },
    });
    await bridge.connect();
    ws.serverMsg({ toolCall: { functionCalls: [{ id: "1", name: "end_session", args: { reason: "done" } }] } });
    expect(onToolCalls).toHaveBeenCalledOnce();
    expect(ws.sent.some((m) => m.toolResponse)).toBe(true);
    expect(onEnd).not.toHaveBeenCalled();
    ws.serverMsg({ serverContent: { turnComplete: true } });
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("flags stop / severe pain from the caller transcript", async () => {
    const onSafety = vi.fn();
    const ws = new FakeLiveWs("ok");
    const bridge = new GeminiLivePhoneBridge({ carrier: new FakeCarrier(), apiKey: "k", models: ["m1"], log: () => undefined, wsFactory: () => ws as unknown as LiveWsLike, events: { onSafety } });
    await bridge.connect();
    ws.serverMsg({ serverContent: { inputTranscription: { text: "ruko" } } });
    expect(onSafety).toHaveBeenCalledWith("stop", false, "ruko");
  });
});

describe("SarvamStt failure signalling", () => {
  function fakeWs() {
    const h: Record<string, (...a: unknown[]) => void> = {};
    const ws = {
      readyState: 1,
      send: () => undefined,
      close: () => undefined,
      on: (e: string, cb: (...a: unknown[]) => void) => {
        h[e] = cb;
      },
    } as unknown as SarvamWsLike;
    return { ws, h };
  }
  it("reports an unexpected close once, but not a deliberate one", () => {
    const { ws, h } = fakeWs();
    const stt = new SarvamStt("hi", { apiKey: "k", connectWs: () => ws });
    const fail = vi.fn();
    stt.onFailure(fail);
    stt.reset();
    h.open!();
    h.close!(1006);
    h.error!();
    expect(fail).toHaveBeenCalledTimes(1);
    expect(fail.mock.calls[0]![0]).toMatch(/closed_1006/);

    const b = fakeWs();
    const stt2 = new SarvamStt("hi", { apiKey: "k", connectWs: () => b.ws });
    const fail2 = vi.fn();
    stt2.onFailure(fail2);
    stt2.reset();
    b.h.open!();
    stt2.close();
    b.h.close!(1000);
    expect(fail2).not.toHaveBeenCalled();
  });
  it("treats auth/quota errors as fatal and ignores one-off glitches", () => {
    const { ws, h } = fakeWs();
    const stt = new SarvamStt("hi", { apiKey: "k", connectWs: () => ws });
    const fail = vi.fn();
    stt.onFailure(fail);
    stt.reset();
    h.open!();
    h.message!(Buffer.from(JSON.stringify({ type: "error", data: { message: "bad frame" } })));
    expect(fail).not.toHaveBeenCalled();
    h.message!(Buffer.from(JSON.stringify({ type: "error", data: { message: "Insufficient credits" } })));
    expect(fail).toHaveBeenCalledTimes(1);
  });
});

describe("VoiceProviderController", () => {
  function runnerStub() {
    return {
      begin: vi.fn(async () => undefined),
      onMedia: vi.fn(),
      onDtmf: vi.fn(),
      onHangup: vi.fn(async () => undefined),
      beginSuspended: vi.fn(async () => undefined),
      suspendForFallback: vi.fn(),
      forwardToFlow: vi.fn(async () => undefined),
      forwardEvent: vi.fn(async () => undefined),
    };
  }
  function sttStub(name = "sarvam") {
    let failure: ((r: string) => void) | null = null;
    return {
      stt: { name, reset: vi.fn(), pushAudio: vi.fn(), onHypothesis: vi.fn(), close: vi.fn(), onFailure: (h: (r: string) => void) => (failure = h) },
      fail: (r: string) => failure?.(r),
    };
  }
  const meta = { callId: "c", elderId: "e", carrier: "vobiz" as const, encoding: "mulaw8k" as const };
  function ctl(opts: { env?: Record<string, string>; connectOk?: boolean; sttName?: string; scripted?: boolean }) {
    const carrier = new FakeCarrier();
    const runner = runnerStub();
    const s = sttStub(opts.sttName);
    const bridges: { sendText: ReturnType<typeof vi.fn>; pushMulaw: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn> }[] = [];
    const c = new VoiceProviderController({
      carrier,
      runner,
      stt: s.stt as never,
      scripted: opts.scripted ?? false,
      env: { GEMINI_API_KEY: "k", SAHARA_MODE: "live", ...(opts.env ?? {}) },
      loadContext: async () => null,
      log: () => undefined,
      bridgeFactory: () => {
        const b = {
          connect: vi.fn(async () => {
            if (opts.connectOk === false) throw new Error("nope");
            return "m";
          }),
          sendText: vi.fn(),
          pushMulaw: vi.fn(),
          interrupt: vi.fn(),
          close: vi.fn(),
        };
        bridges.push(b as never);
        return b as never;
      },
    });
    return { c, carrier, runner, s, bridges };
  }

  it("healthy call: primary pipeline only, Gemini Live never touched", async () => {
    const { c, runner, bridges } = ctl({});
    c.start(meta);
    c.onMedia(new Uint8Array(160));
    c.onDtmf("1");
    expect(runner.begin).toHaveBeenCalledOnce();
    expect(runner.onMedia).toHaveBeenCalledOnce();
    expect(runner.onDtmf).toHaveBeenCalledWith("1");
    expect(bridges).toHaveLength(0);
    expect(c.currentMode).toBe("primary");
  });

  it("STT failure hands the call to Gemini Live once", async () => {
    const { c, runner, s, bridges, carrier } = ctl({});
    c.start(meta);
    s.fail("closed_1006");
    await vi.waitFor(() => expect(c.currentMode).toBe("live"));
    expect(runner.suspendForFallback).toHaveBeenCalledOnce();
    expect(carrier.clears).toBe(1);
    expect(bridges[0]!.sendText.mock.calls[0]![0]).toMatch(/closed_1006/);
    s.fail("again");
    await c.fallback("tts_failed");
    expect(bridges).toHaveLength(1);
    c.onMedia(new Uint8Array(160));
    expect(bridges[0]!.pushMulaw).toHaveBeenCalledOnce();
    expect(runner.onMedia).not.toHaveBeenCalled();
  });

  it("TTS failure carries the line that could not be spoken", async () => {
    const { c, bridges } = ctl({});
    c.start(meta);
    c.onPrimaryTtsFailure(new Error("bulbul 500"), "Ab haath upar kijiye");
    await vi.waitFor(() => expect(c.currentMode).toBe("live"));
    expect(bridges[0]!.sendText.mock.calls[0]![0]).toMatch(/Ab haath upar kijiye/);
  });

  it("stays on the primary pipeline when Gemini Live cannot connect", async () => {
    const { c, runner } = ctl({ connectOk: false });
    c.start(meta);
    await c.fallback("stt_closed");
    expect(c.currentMode).toBe("primary");
    expect(runner.suspendForFallback).not.toHaveBeenCalled();
  });

  it("does nothing without GEMINI_API_KEY", async () => {
    const { c, bridges } = ctl({ env: { GEMINI_API_KEY: "" } });
    c.start(meta);
    await c.fallback("stt_closed");
    expect(bridges).toHaveLength(0);
  });

  it("SAHARA_VOICE_PROVIDER=gemini-live starts on Gemini Live and buffers early audio", async () => {
    const { c, runner, bridges } = ctl({ env: { SAHARA_VOICE_PROVIDER: "gemini-live" } });
    c.start(meta);
    c.onMedia(new Uint8Array(160));
    await vi.waitFor(() => expect(c.currentMode).toBe("live"));
    expect(runner.begin).not.toHaveBeenCalled();
    expect(runner.beginSuspended).toHaveBeenCalledOnce();
    expect(bridges[0]!.pushMulaw).toHaveBeenCalledOnce();
    expect(bridges[0]!.sendText.mock.calls[0]![0]).toMatch(/call start/);
  });

  it("forced Gemini Live that cannot connect falls back to the standard pipeline", async () => {
    const { c, runner } = ctl({ env: { SAHARA_VOICE_PROVIDER: "gemini-live" }, connectOk: false });
    c.start(meta);
    await vi.waitFor(() => expect(runner.begin).toHaveBeenCalledOnce());
    expect(c.currentMode).toBe("primary");
  });

  it("scripted sim calls never use Gemini Live", async () => {
    const { c, runner, bridges } = ctl({ env: { SAHARA_VOICE_PROVIDER: "gemini-live" }, scripted: true });
    c.start(meta);
    expect(runner.begin).toHaveBeenCalledOnce();
    expect(bridges).toHaveLength(0);
  });

  it("no STT provider while live → Gemini Live from the start", async () => {
    const { c, runner } = ctl({ sttName: "stub" });
    c.start(meta);
    await vi.waitFor(() => expect(c.currentMode).toBe("live"));
    expect(runner.begin).not.toHaveBeenCalled();
  });

  it("key 9 during a live fallback call stops audio and tells the flow", async () => {
    const { c, bridges, runner } = ctl({ env: { SAHARA_VOICE_PROVIDER: "gemini-live" } });
    c.start(meta);
    await vi.waitFor(() => expect(c.currentMode).toBe("live"));
    c.onDtmf("9");
    expect((bridges[0] as unknown as { interrupt: ReturnType<typeof vi.fn> }).interrupt).toHaveBeenCalled();
    expect(runner.forwardToFlow).toHaveBeenCalledWith({ type: "dtmf", digit: "9" });
  });

  it("hangup closes the bridge and still reports to the flow", async () => {
    const { c, bridges, runner } = ctl({ env: { SAHARA_VOICE_PROVIDER: "gemini-live" } });
    c.start(meta);
    await vi.waitFor(() => expect(c.currentMode).toBe("live"));
    await c.onHangup();
    expect(bridges[0]!.close).toHaveBeenCalled();
    expect(runner.onHangup).toHaveBeenCalled();
  });
});
