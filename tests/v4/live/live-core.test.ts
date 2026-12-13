import { describe, expect, it, vi } from "vitest";
import { detectLocale, normalizeLocale, MULTILINGUAL_STOP } from "@/v4/live/lang";
import { nextSpeakingState, SPEAK_HOLD_MS } from "@/v4/live/speaking";
import { parseToolCalls } from "@/v4/live/tools";
import { clientLiveSetup, lockedLiveSetup, LIVE_MODELS } from "@/v4/live/config";
import { SAHARA_LIVE_SYSTEM_PROMPT } from "@/v4/live/system-prompt";
import { hardStopLiveAudio, LIVE_FLUSH_BUDGET_MS, STOP_CLIP_PROMPT_ID } from "@/v4/video/stop9";
import { GeminiLiveClient } from "@/v4/live/gemini-live-client";
import { CAMERA_PRIVACY_LABEL } from "@/v4/contracts";

describe("multilingual locale detection", () => {
  it.each([
    ["ठीक है, आज धीरे-धीरे करेंगे।", "hi"],
    ["ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਪਾਪਾ ਜੀ", "pa"],
    ["வணக்கம் அப்பா", "ta"],
    ["నమస్కారం నాన్నగారు", "te"],
    ["ನಮಸ್ಕಾರ ಅಪ್ಪಾ", "kn"],
    ["नमस्कार, आपण हळू करूया आहे", "mr"],
    ["নমস্কার বাবা", "bn"],
    ["નમસ્તે પપ્પા", "gu"],
    ["Shabaash Papa ji, dheere se", "hi"],
    ["Well done, raise your arms slowly", "en-IN"],
    ["Well done Papa ji, slowly now.", "en-IN"],
  ])("%s → %s", (text, loc) => expect(detectLocale(text)).toBe(loc));
  it("uses the hint for Latin text and normalises BCP-47", () => {
    expect(detectLocale("vanakkam", "ta-IN")).toBe("ta");
    expect(normalizeLocale("od-IN")).toBe("or");
    expect(normalizeLocale("Tamil")).toBe("ta");
  });
  it("catches stop words across languages", () => {
    for (const s of ["ruko", "रुको", "बस करो", "ਰੁਕੋ", "நிறுத்து", "ఆపు", "ನಿಲ್ಲಿಸಿ", "थांबा", "থামো", "થોભો", "please stop"]) {
      expect(MULTILINGUAL_STOP.test(s)).toBe(true);
    }
    expect(MULTILINGUAL_STOP.test("haath upar karo")).toBe(false);
  });
});

describe("speaking hysteresis", () => {
  it("turns on fast and off only after a quiet hold", () => {
    let s = nextSpeakingState({ speaking: false, quietSince: null }, 0.2, 0);
    expect(s.speaking).toBe(true);
    s = nextSpeakingState(s, 0.0, 10);
    expect(s.speaking).toBe(true);
    s = nextSpeakingState(s, 0.0, 10 + SPEAK_HOLD_MS - 1);
    expect(s.speaking).toBe(true);
    s = nextSpeakingState(s, 0.0, 10 + SPEAK_HOLD_MS);
    expect(s.speaking).toBe(false);
  });
  it("ignores low noise while idle", () => {
    expect(nextSpeakingState({ speaking: false, quietSince: null }, 0.02, 0).speaking).toBe(false);
  });
});

describe("live tools + setup", () => {
  it("parses and validates tool calls", () => {
    const calls = parseToolCalls([
      { id: "1", name: "report_pain", args: { level: "bahut", where: "kandha" } },
      { id: "2", name: "log_rep", args: { n: 3 } },
      { id: "3", name: "rm_rf", args: {} },
    ]);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatchObject({ name: "report_pain", args: { level: "bahut" } });
  });
  it("prefers the lowest-latency model and locks persona + tools", () => {
    expect(LIVE_MODELS[0]).toBe("gemini-4-live");
    const locked = lockedLiveSetup("gemini-4-live");
    expect(locked.model).toBe("models/gemini-4-live");
    expect(locked.generationConfig.responseModalities).toEqual(["AUDIO"]);
    const setup = clientLiveSetup("gemini-3.8-live", "h1").setup;
    expect(setup.sessionResumption).toEqual({ handle: "h1" });
    expect(setup.contextWindowCompression).toBeDefined();
    expect(setup.realtimeInputConfig.activityHandling).toBe("START_OF_ACTIVITY_INTERRUPTS");
  });
  it("system prompt is explicitly multilingual and non-medical", () => {
    for (const w of ["Tamil", "Telugu", "Kannada", "Marathi", "Bengali", "Gujarati", "Punjabi", "Hinglish", "not a doctor"]) {
      expect(SAHARA_LIVE_SYSTEM_PROMPT).toContain(w);
    }
  });
});

describe("Stop 9 with live audio", () => {
  it("flushes players before pausing sinks, inside the budget", () => {
    const order: string[] = [];
    const ms = hardStopLiveAudio([{ flush: () => void order.push("flush") }], [{ pause: () => void order.push("pause") }]);
    expect(order).toEqual(["flush", "pause"]);
    expect(ms).toBeLessThan(LIVE_FLUSH_BUDGET_MS);
    expect(STOP_CLIP_PROMPT_ID).toBe("alert.stop_now");
  });
  it("privacy label is honest about Gemini frames", () => {
    expect(CAMERA_PRIVACY_LABEL.en).toBe("Short frames go to Gemini during the call — nothing is saved.");
  });
});

describe("GeminiLiveClient", () => {
  function fakeWs() {
    const sent: string[] = [];
    const ws = {
      readyState: 1,
      sent,
      send: (d: string) => void sent.push(d),
      close: vi.fn(),
      onopen: null as ((e: unknown) => void) | null,
      onmessage: null as ((e: { data: unknown }) => void) | null,
      onclose: null as ((e: { code: number; reason: string }) => void) | null,
      onerror: null as ((e: unknown) => void) | null,
    };
    return ws;
  }
  it("sends setup with token, then routes audio, transcripts, tools and resumption", async () => {
    const ws = fakeWs();
    let url = "";
    const got: string[] = [];
    const c = new GeminiLiveClient(
      "gemini-4-live",
      {
        onAudio: (b) => got.push("audio:" + b),
        onOutputText: (t) => got.push("out:" + t),
        onInputText: (t) => got.push("in:" + t),
        onToolCalls: (calls) => got.push("tool:" + calls[0].name),
        onResumeHandle: (h) => got.push("handle:" + h),
        onInterrupted: () => got.push("interrupted"),
      },
      (u) => {
        url = u;
        return ws;
      },
    );
    const p = c.connect("auth_tokens/abc");
    ws.onopen?.({});
    expect(url).toContain("access_token=auth_tokens%2Fabc");
    expect(JSON.parse(ws.sent[0]).setup.model).toBe("models/gemini-4-live");
    ws.onmessage?.({ data: JSON.stringify({ setupComplete: {} }) });
    await p;
    const msg = (o: unknown) => ws.onmessage?.({ data: JSON.stringify(o) });
    msg({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data: "AAA=" } }] }, outputTranscription: { text: "नमस्ते" } } });
    msg({ serverContent: { inputTranscription: { text: "ruko" }, interrupted: true } });
    msg({ toolCall: { functionCalls: [{ id: "t", name: "report_pain", args: { level: "thoda" } }] } });
    msg({ sessionResumptionUpdate: { newHandle: "H2", resumable: true } });
    await new Promise((r) => setTimeout(r, 0));
    expect(got).toEqual(["audio:AAA=", "out:नमस्ते", "interrupted", "in:ruko", "tool:report_pain", "handle:H2"]);
    c.sendFrame("JPEG");
    expect(JSON.parse(ws.sent.at(-1)!).realtimeInput.video.mimeType).toBe("image/jpeg");
    c.sendAudio("PCM");
    expect(JSON.parse(ws.sent.at(-1)!).realtimeInput.audio.mimeType).toBe("audio/pcm;rate=16000");
  });
});
