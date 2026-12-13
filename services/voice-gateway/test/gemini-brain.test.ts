import { describe, expect, it, vi } from "vitest";
import {
  GeminiBrain,
  createSentenceChunker,
  isDeterministicTurn,
  parseStreamChunk,
  phoneBrainMode,
  pickReplyLocale,
  ttsLocaleToPackLocale,
} from "../src/brain/gemini-brain";
import type { CarrierPort, CallStartMeta, PlayPayload } from "../src/carriers/types";
import type { SttAdapter, SttHypothesis } from "../src/stt/types";
import { V3CallRunner } from "../src/v3-runner";
import type { FlowInput, FlowOutput } from "@/v3/contracts";

function sse(chunks: unknown[]): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      for (const ch of chunks) c.enqueue(enc.encode("data: " + JSON.stringify(ch) + "\r\n\r\n"));
      c.close();
    },
  });
  return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}
const textChunk = (t: string) => ({ candidates: [{ content: { parts: [{ text: t }] } }] });

describe("phone brain mode + language routing", () => {
  it("defaults to cascade only in live mode; clips is the kill switch", () => {
    expect(phoneBrainMode({ SAHARA_MODE: "live" })).toBe("cascade");
    expect(phoneBrainMode({})).toBe("clips");
    expect(phoneBrainMode({ SAHARA_MODE: "live", SAHARA_PHONE_BRAIN: "clips" })).toBe("clips");
    expect(phoneBrainMode({ SAHARA_PHONE_BRAIN: "live" })).toBe("live");
  });
  it.each([
    ["ஆமாம், நான் தயார்", "ta-IN", "ta"],
    ["ਹਾਂ ਜੀ", "pa-IN", "pa"],
    ["हो, मी तयार आहे", "mr-IN", "mr"],
    ["हाँ जी, मैं तैयार हूँ", "hi-IN", "hi"],
    ["Mere ghutne mein thoda dard hai.", "en-IN", "hi"],
    ["Yes I am ready", "en-IN", "en-IN"],
    ["ಹೌದು", "kn-IN", "kn"],
    ["হ্যাঁ, আমি তৈরি", "bn-IN", "bn"],
    ["હા, હું તૈયાર છું", "gu-IN", "gu"],
    ["అవును", "te-IN", "te"],
  ])("%s → %s", (text, stt, loc) => expect(pickReplyLocale(text, stt)).toBe(loc));
  it("routes voiceless locales to the nearest Bulbul voice", () => {
    expect(ttsLocaleToPackLocale("ur")).toBe("hi");
    expect(ttsLocaleToPackLocale("as")).toBe("bn");
    expect(ttsLocaleToPackLocale("ta")).toBe("ta");
  });
});

describe("sentence chunker", () => {
  it("emits each sentence as soon as it closes, across scripts", () => {
    const out: string[] = [];
    const c = createSentenceChunker((s) => out.push(s));
    c.push("Bahut badhiya Papa ji. Ab haath ");
    expect(out).toEqual(["Bahut badhiya Papa ji."]);
    c.push("upar kijiye। ধীরে ধীরে করুন! Last");
    expect(out).toEqual(["Bahut badhiya Papa ji.", "Ab haath upar kijiye।", "ধীরে ধীরে করুন!"]);
    c.flush();
    expect(out.at(-1)).toBe("Last");
  });
  it("glues a too-short sentence to the next one", () => {
    const out: string[] = [];
    const c = createSentenceChunker((s) => out.push(s));
    c.push("Ji. Ab dheere se haath upar kijiye. ");
    expect(out).toEqual(["Ji. Ab dheere se haath upar kijiye."]);
  });
  it("parses SSE chunks with text and function calls", () => {
    const r = parseStreamChunk(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Hi." }, { functionCall: { name: "log_rep", args: {} } }] } }] }));
    expect(r.text).toBe("Hi.");
    expect(r.calls).toHaveLength(1);
  });
});

describe("GeminiBrain.respond", () => {
  const input = { utterance: "ஆமாம்", sttLanguage: "ta-IN", callLocale: "hi" as const, script: [], history: [] };
  it("streams sentences with locale and collects tool calls", async () => {
    const fetchImpl = vi.fn(async () =>
      sse([
        textChunk("நன்று ஐயா. "),
        textChunk("மெதுவாக கைகளை உயர்த்துங்கள்."),
        { candidates: [{ content: { parts: [{ functionCall: { name: "report_pain", args: { level: "thoda", where: "knee" } } }] } }] },
      ]),
    );
    const got: string[] = [];
    const b = new GeminiBrain({ apiKey: "k", fetch: fetchImpl as unknown as typeof fetch });
    const r = await b.respond(input, (s, loc) => got.push(loc + ":" + s));
    expect(r.ok).toBe(true);
    expect(got).toEqual(["ta:நன்று ஐயா.", "ta:மெதுவாக கைகளை உயர்த்துங்கள்."]);
    expect(r.toolCalls[0]).toMatchObject({ name: "report_pain", args: { level: "thoda" } });
    const body = JSON.parse(String((fetchImpl.mock.calls[0] as unknown[])[1] && ((fetchImpl.mock.calls[0] as unknown[])[1] as RequestInit).body));
    expect(body.tools[0].functionDeclarations.map((f: { name: string }) => f.name)).toEqual(["report_pain", "log_rep", "end_session"]);
  });
  it("times out cleanly when no sentence arrives in time", async () => {
    const fetchImpl = vi.fn(
      (_u: unknown, init?: RequestInit) =>
        new Promise<Response>((_res, rej) => init?.signal?.addEventListener("abort", () => rej(new Error("aborted")))),
    );
    const b = new GeminiBrain({ apiKey: "k", fetch: fetchImpl as unknown as typeof fetch, firstSentenceMs: 30 });
    const r = await b.respond(input, () => undefined);
    expect(r).toMatchObject({ ok: false, reason: "timeout" });
  });
  it("is unconfigured without a key", async () => {
    const r = await new GeminiBrain({ apiKey: "" }).respond(input, () => undefined);
    expect(r.reason).toBe("no_key");
  });
});

/* ---------------- runner integration ---------------- */

const meta: CallStartMeta = { callId: "brain-call", elderId: "elder-1", carrier: "vobiz", encoding: "mulaw8k", persona: "hi" };

function flowOut(over: Partial<FlowOutput> = {}, phase: FlowOutput["next"]["phase"] = "in_session"): FlowOutput {
  return {
    next: {
      callId: meta.callId,
      plan: { id: "p", elderId: "elder-1", date: "2026-12-13", lang: "hi", source: "general", steps: ["exercise"], exercises: [], adjustments: [], medicineIds: [], memoryCheck: false, createdAt: new Date().toISOString() },
      phase,
      stepIndex: 1,
      exerciseIndex: 0,
      rep: 0,
      expect: "any",
      calmTries: 0,
    },
    say: [{ promptId: "v3.exercise.arms", text: "Ab dono haath dheere se upar uthaiye." }],
    expect: "any",
    events: [],
    timers: [],
    hangup: false,
    ...over,
  };
}

function harness(brainImpl: { respond: GeminiBrain["respond"]; configured: boolean }, flow: (i: FlowInput) => FlowOutput = () => flowOut()) {
  let handler: ((h: SttHypothesis) => void) | null = null;
  const stt: SttAdapter = { name: "stub", reset: () => {}, pushAudio: () => {}, close: () => {}, onHypothesis: (h) => (handler = h) };
  const plays: PlayPayload[] = [];
  let cleared = 0;
  const carrier: CarrierPort = { play: (p) => void plays.push(p), clearAudio: () => void (cleared += 1), hangup: () => {} };
  const inputs: FlowInput[] = [];
  const synth = vi.fn(async (_l: unknown, text: string) => ({ mp3: Buffer.alloc(0), ulaw: Buffer.from("U:" + text) }));
  const events: string[] = [];
  const runner = new V3CallRunner({
    startFlow: async () => ({ output: flowOut({ say: [], expect: "any" }) }) as never,
    deliverInput: async (_id, input) => {
      inputs.push(input);
      return flow(input);
    },
    postEvent: async (e) => void events.push(e.kind),
    brainMode: "cascade",
    brain: brainImpl,
    synth: synth as never,
  });
  return {
    runner,
    plays,
    inputs,
    events,
    synth,
    get cleared() {
      return cleared;
    },
    begin: () => runner.begin(meta, carrier, stt),
    say: async (text: string, language?: string) => {
      handler?.({ text, isFinal: true, confidence: 0.9, language });
      await new Promise((r) => setTimeout(r, 20));
    },
  };
}

describe("V3CallRunner cascade brain", () => {
  it("voices free speech through Gemini sentences (μ-law PCM), not clips", async () => {
    const respond = vi.fn(async (_i, onSentence) => {
      onSentence("நன்று ஐயா.", "ta");
      onSentence("கைகளை உயர்த்துங்கள்.", "ta");
      return { ok: true, sentences: ["a", "b"], toolCalls: [], locale: "ta", firstSentenceMs: 400 } as never;
    });
    const h = harness({ respond, configured: true });
    await h.begin();
    await h.say("ஆமாம், நான் தயார்", "ta-IN");
    expect(respond).toHaveBeenCalledOnce();
    expect(respond.mock.calls[0][0]).toMatchObject({ sttLanguage: "ta-IN", script: [{ promptId: "v3.exercise.arms" }] });
    const pcm = h.plays.filter((p) => p.kind === "pcm");
    expect(pcm).toHaveLength(2);
    expect(h.plays.some((p) => p.kind === "clip" && p.text === "Ab dono haath dheere se upar uthaiye.")).toBe(false);
    expect(h.synth.mock.calls[0][0]).toBe("ta");
  });

  it("falls back to the flow's clips when Gemini times out (never silent)", async () => {
    const respond = vi.fn(async () => ({ ok: false, reason: "timeout", sentences: [], toolCalls: [], locale: "hi", firstSentenceMs: null }) as never);
    const h = harness({ respond, configured: true });
    await h.begin();
    await h.say("haan ji");
    expect(h.plays.some((p) => p.kind === "clip" && p.text === "Ab dono haath dheere se upar uthaiye.")).toBe(true);
  });

  it("keeps safety/consent turns verbatim (brain never consulted)", async () => {
    const respond = vi.fn();
    const h = harness({ respond: respond as never, configured: true }, () =>
      flowOut({ say: [{ promptId: "v3.consent", text: "consent" }], expect: "yes_no" }),
    );
    await h.begin();
    await h.say("haan ji");
    expect(respond).not.toHaveBeenCalled();
    expect(h.plays.some((p) => p.kind === "clip" && p.text === "consent")).toBe(true);
  });

  it("red-flag speech bypasses the brain", async () => {
    const respond = vi.fn();
    const h = harness({ respond: respond as never, configured: true });
    await h.begin();
    await h.say("seene mein dard ho raha hai");
    expect(respond).not.toHaveBeenCalled();
    expect(h.inputs.at(-1)).toMatchObject({ type: "speech", text: "seene mein dard ho raha hai" });
  });

  it.each(["ruko", "நிறுத்து", "ਰੁਕੋ", "stop"])("spoken stop %s is deterministic: clears audio, no brain", async (word) => {
    const respond = vi.fn();
    const h = harness({ respond: respond as never, configured: true }, () => flowOut({ say: [] }, "stopped"));
    await h.begin();
    await h.say(word);
    expect(respond).not.toHaveBeenCalled();
    expect(h.cleared).toBeGreaterThan(0);
  });

  it("report_pain bahut from the brain triggers the key-9 stop path", async () => {
    const respond = vi.fn(async (_i, onSentence) => {
      onSentence("Papa ji, ruk jaiye.", "hi");
      return { ok: true, sentences: ["x"], toolCalls: [{ id: "1", name: "report_pain", args: { level: "bahut", where: "knee" } }], locale: "hi", firstSentenceMs: 300 } as never;
    });
    const h = harness({ respond, configured: true });
    await h.begin();
    await h.say("ghutne mein dikkat hai");
    await new Promise((r) => setTimeout(r, 20));
    expect(h.events).toContain("pain.reported");
    expect(h.cleared).toBeGreaterThan(0);
    expect(h.inputs.some((i) => i.type === "dtmf" && i.digit === "9")).toBe(true);
  });

  it("clips mode never calls the brain", async () => {
    const respond = vi.fn();
    const h = harness({ respond: respond as never, configured: true });
    (h.runner as unknown as { brainMode: string }).brainMode = "clips";
    await h.begin();
    await h.say("haan ji");
    expect(respond).not.toHaveBeenCalled();
  });
});

describe("isDeterministicTurn", () => {
  it("flags stop/red-flag phases and pain scales", () => {
    expect(isDeterministicTurn(flowOut({}, "stopped"))).toBe(true);
    expect(isDeterministicTurn(flowOut({ expect: "pain_1_5" }))).toBe(true);
    expect(isDeterministicTurn(flowOut())).toBe(false);
  });
});

describe("multilingual phone turns (per-turn language passthrough)", () => {
  it("picks the reply voice per turn: romanized regional cues, and short turns keep the previous language", () => {
    expect(pickReplyLocale("vanakkam romba nalla irukku", "en-IN")).toBe("ta");
    expect(pickReplyLocale("ok", "en-IN", "hi", "ta")).toBe("ta");
    expect(pickReplyLocale("", null, "hi", "bn")).toBe("bn");
    expect(pickReplyLocale("ହଁ, ମୁଁ ପ୍ରସ୍ତୁତ", "od-IN")).toBe("or");
    expect(ttsLocaleToPackLocale("or")).toBe("or");
  });

  it("tells Gemini the exact detected language of this turn", async () => {
    const fetchImpl = vi.fn(async (_u: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.contents[0].parts[0].text).toContain("Detected language of this turn: Telugu (te-IN)");
      expect(body.systemInstruction.parts[0].text).toContain("Odia (od-IN)");
      return sse([textChunk("సరే నాన్నగారు, నెమ్మదిగా చేద్దాం.")]);
    });
    const got: string[] = [];
    const r = await new GeminiBrain({ apiKey: "k", fetch: fetchImpl as unknown as typeof fetch }).respond(
      { utterance: "అవును", sttLanguage: "te-IN", callLocale: "hi", previousLocale: "hi", script: [], history: [] },
      (_s, loc) => got.push(loc),
    );
    expect(r).toMatchObject({ ok: true, locale: "te" });
    expect(got).toEqual(["te"]);
  });

  it("Sarvam STT uses od-IN for Odia", async () => {
    const { sarvamSttConfig } = await import("../src/stt/locale-config");
    expect(sarvamSttConfig("or").language_code).toBe("od-IN");
  });

  it("runner follows Papa ji Hindi → Tamil → English: STT language in, Bulbul voice switches next turn", async () => {
    const respond = vi.fn(async (input: { utterance: string; sttLanguage?: string; previousLocale?: string | null }, onSentence: (s: string, l: never) => void) => {
      const locale = pickReplyLocale(input.utterance, input.sttLanguage, "hi", input.previousLocale as never);
      onSentence("reply.", locale as never);
      return { ok: true, sentences: ["reply."], toolCalls: [], locale, firstSentenceMs: 300 } as never;
    });
    const h = harness({ respond: respond as never, configured: true });
    await h.begin();
    await h.say("हाँ जी, मैं तैयार हूँ", "hi-IN");
    await h.say("ஆமாம், நான் தயார்", "ta-IN");
    await h.say("Yes I am ready now", "en-IN");
    expect(respond.mock.calls.map((c) => [c[0].sttLanguage, c[0].previousLocale])).toEqual([
      ["hi-IN", null],
      ["ta-IN", "hi"],
      ["en-IN", "ta"],
    ]);
    expect(h.synth.mock.calls.map((c) => c[0])).toEqual(["hi", "ta", "en-IN"]);
  });

  it.each(["நிறுத்துங்க", "ఆపండి", "thamba", "ରୁହନ୍ତୁ"])("spoken stop %s takes the key-9 path without the brain", async (text) => {
    const respond = vi.fn();
    const h = harness({ respond: respond as never, configured: true });
    await h.begin();
    await h.say(text);
    expect(respond).not.toHaveBeenCalled();
    expect(h.cleared).toBeGreaterThan(0);
  });

  it("severe pain in any language stops like key 9; mild pain goes to the flow/brain", async () => {
    const respond = vi.fn(async () => ({ ok: true, sentences: [], toolCalls: [], locale: "hi", firstSentenceMs: null }) as never);
    const h = harness({ respond, configured: true });
    await h.begin();
    await h.say("romba valikkudhu", "ta-IN");
    expect(respond).not.toHaveBeenCalled();
    expect(h.cleared).toBeGreaterThan(0);
    expect(h.events).toContain("pain.reported");
    expect(h.inputs.some((i) => i.type === "dtmf" && i.digit === "9")).toBe(true);

    const mild = harness({ respond, configured: true });
    await mild.begin();
    await mild.say("ghutne mein thoda dard hai", "hi-IN");
    expect(mild.cleared).toBe(0);
  });
});
