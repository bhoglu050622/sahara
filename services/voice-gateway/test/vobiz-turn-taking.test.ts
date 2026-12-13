import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("../src/tts/bulbul", () => ({
  synthesizeDynamicLine: vi.fn(async () => ({ ulaw: Buffer.alloc(800, 0x7f), mp3: Buffer.alloc(0) })),
}));

import type { FlowInput, FlowOutput, FlowState } from "@/v3/contracts";
import { startFlow, stepFlow } from "@/v3/domain/flow";
import type { SttAdapter, SttHypothesis } from "../src/stt/types";
import { VobizCarrierSession } from "../src/carriers/vobiz";
import { V3CallRunner } from "../src/v3-runner";
import { minimalGeneralPlan } from "../../../tests/v3/domain/fixtures";

/** STT stub: after N inbound frames, "hears" the configured phrase as a final transcript. */
function scriptedStt(phrase: string, afterFrames = 10): SttAdapter & { frames: number } {
  let handler: ((h: SttHypothesis) => void) | null = null;
  const stt = {
    name: "scripted",
    frames: 0,
    reset() {},
    onHypothesis(h: (x: SttHypothesis) => void) {
      handler = h;
    },
    pushAudio() {
      stt.frames += 1;
      if (stt.frames === afterFrames) handler?.({ text: phrase, isFinal: true, confidence: 0.9 });
    },
    close() {},
  };
  return stt;
}

const flush = () => new Promise((r) => setTimeout(r, 20));
const silentFrame = Buffer.alloc(160, 0xff).toString("base64");
let prevKey: string | undefined;

beforeAll(() => {
  prevKey = process.env.SARVAM_API_KEY;
  process.env.SARVAM_API_KEY = "test-key-not-real"; // TTS is mocked above: zero spend
});
afterAll(() => {
  if (prevKey === undefined) delete process.env.SARVAM_API_KEY;
  else process.env.SARVAM_API_KEY = prevKey;
});

async function runTurn(phrase: string) {
  const plan = minimalGeneralPlan("hi");
  const callId = "turn-" + phrase.length;
  let state: FlowState | null = null;
  const inputs: FlowInput[] = [];
  const outputs: FlowOutput[] = [];
  const runner = new V3CallRunner({
    startFlow: async () => {
      const output = startFlow(plan, callId);
      state = output.next;
      return { output } as never;
    },
    deliverInput: async (_id: string, input: FlowInput) => {
      inputs.push(input);
      const out = stepFlow(state!, input);
      state = out.next;
      outputs.push(out);
      return out;
    },
    postEvent: (async () => undefined) as never,
  });
  const sent: Array<{ event: string; media?: { payload: string; contentType: string; sampleRate: number } }> = [];
  const carrier = new VobizCarrierSession(
    { callId, elderId: plan.elderId, carrier: "vobiz", encoding: "mulaw8k", persona: "hi" },
    (data) => sent.push(JSON.parse(data)),
  );
  const stt = scriptedStt(phrase);
  carrier.attach({
    onStart: (meta) => void runner.begin(meta, carrier, stt),
    onMedia: (f) => runner.onMedia(f.payload),
    onDtmf: (d) => runner.onDtmf(d),
    onHangup: () => void runner.onHangup(),
  });

  carrier.onStreamStart("stream-1"); // Vobiz "start"
  await flush();
  const greetingFrames = sent.filter((m) => m.event === "playAudio").length;
  for (let i = 0; i < 12; i++) carrier.onMediaPayload(silentFrame); // Vobiz inbound "media"
  await flush();
  await flush();
  const replyFrames = sent.filter((m) => m.event === "playAudio").length - greetingFrames;
  await runner.onHangup();
  carrier.dispose();
  return { greetingFrames, replyFrames, inputs, outputs, sent, stt };
}

describe("Vobiz phone turn: inbound media -> STT -> flow -> outbound playAudio", () => {
  it("answers a spoken 'ठीक है' with new audio (was silent before the fix)", async () => {
    const r = await runTurn("ठीक है।");
    expect(r.greetingFrames).toBeGreaterThan(0);
    expect(r.stt.frames).toBeGreaterThanOrEqual(10);
    expect(r.inputs[0]).toMatchObject({ type: "speech", final: true });
    expect(r.outputs[0].say.length).toBeGreaterThan(0);
    expect(r.replyFrames).toBeGreaterThan(0);
    const play = r.sent.find((m) => m.event === "playAudio")!;
    expect(play.media).toMatchObject({ contentType: "audio/x-mulaw", sampleRate: 8000 });
  });

  it("re-prompts instead of going silent when the words don't answer", async () => {
    const r = await runTurn("mausam kaisa hai");
    expect(r.outputs[0].say[0]?.promptId).toBe("v3.repeat");
    expect(r.replyFrames).toBeGreaterThan(0);
  });
});
