import WebSocket from "ws";
import type { CarrierPort } from "../carriers/types";
import { MulawToPcm16k, Pcm24kToMulaw8k } from "../audio/live-resample";
import { SAHARA_LIVE_TOOLS, parseToolCalls, type LiveToolCall } from "@/v4/live/tools";
import { detectSafety } from "@/v4/live/lang";
import { PHONE_LIVE_VOICE, buildPhoneLivePrompt, type PhoneLiveContext } from "./phone-prompt";

/**
 * Gemini Live phone bridge (fallback voice path).
 * Vobiz μ-law 8 kHz → PCM 16 kHz → Gemini Live (BidiGenerateContent) → PCM 24 kHz → μ-law 8 kHz → Vobiz playAudio.
 * Verified model names (13 Dec 2026, models.list bidiGenerateContent): gemini-4-live, gemini-3.8-live,
 * gemini-2.5-flash-native-audio-preview-12-2025.
 */
export const LIVE_PHONE_MODELS = [
  "gemini-4-live",
  "gemini-3.8-live",
  "gemini-2.5-flash-native-audio-preview-12-2025",
] as const;

const LIVE_WS_URL =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent";
const SETUP_TIMEOUT_MS = 4_000;
const CONNECT_BUDGET_MS = 10_000;
const MAX_PENDING_INPUT_BYTES = 16_000 * 2 * 3; // ~3 s of 16 kHz PCM16 queued while connecting
const SEND_AUDIO_MIN_BYTES = 320; // 40 ms of 8 kHz μ-law
const FIRST_PLAY_BYTES = 640; // 80 ms: first audio leaves as early as possible
const NEXT_PLAY_BYTES = 1_600; // 200 ms per carrier.play afterwards

export type LiveWsLike = {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  on(event: "open", cb: () => void): unknown;
  on(event: "message", cb: (data: Buffer | string) => void): unknown;
  on(event: "close", cb: (code: number, reason: Buffer | string) => void): unknown;
  on(event: "error", cb: (err: Error) => void): unknown;
};
export type LiveWsFactory = (url: string) => LiveWsLike;

/** Models to try, in order. GEMINI_LIVE_PHONE_MODEL (comma list) overrides; unknown names are still passed through. */
export function livePhoneModels(env: Record<string, string | undefined> = process.env): string[] {
  const raw = env.GEMINI_LIVE_PHONE_MODEL?.trim();
  if (!raw) return [...LIVE_PHONE_MODELS];
  const list = raw.split(/[,\s]+/).map((m) => m.replace(/^models\//, "")).filter(Boolean);
  return list.length ? list : [...LIVE_PHONE_MODELS];
}

export function geminiLiveConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.GEMINI_API_KEY?.trim());
}

/** "gemini-live" (or "gemini_live"/"live") forces Gemini Live as the primary phone voice path. */
export function geminiLiveForced(env: Record<string, string | undefined> = process.env): boolean {
  const v = env.SAHARA_VOICE_PROVIDER?.trim().toLowerCase().replace(/_/g, "-");
  return v === "gemini-live" || v === "live";
}

export function buildLiveSetup(model: string, systemPrompt: string, resumeHandle?: string | null) {
  return {
    setup: {
      model: "models/" + model,
      generationConfig: {
        responseModalities: ["AUDIO"],
        temperature: 0.6,
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: PHONE_LIVE_VOICE } } },
      },
      systemInstruction: { parts: [{ text: systemPrompt }] },
      tools: SAHARA_LIVE_TOOLS,
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      contextWindowCompression: { slidingWindow: {} },
      sessionResumption: resumeHandle ? { handle: resumeHandle } : {},
      realtimeInputConfig: {
        automaticActivityDetection: {
          disabled: false,
          startOfSpeechSensitivity: "START_SENSITIVITY_HIGH",
          endOfSpeechSensitivity: "END_SENSITIVITY_HIGH",
          prefixPaddingMs: 120,
          silenceDurationMs: 600,
        },
        activityHandling: "START_OF_ACTIVITY_INTERRUPTS",
      },
    },
  };
}

export type PhoneBridgeEvents = {
  /** Tool call from the model (report_pain / log_rep / end_session). */
  onToolCalls?: (calls: LiveToolCall[]) => void;
  /** Deterministic safety hit on the caller's transcript (severe pain or stop). */
  onSafety?: (kind: "stop" | "pain", severe: boolean, text: string) => void;
  /** The model finished a turn after end_session, or the caller asked to stop for today. */
  onEndRequested?: () => void;
  /** Socket dropped after being ready and could not be resumed. */
  onLost?: (reason: string) => void;
};

export type PhoneBridgeOpts = {
  carrier: CarrierPort;
  apiKey?: string;
  models?: string[];
  context?: PhoneLiveContext | null;
  events?: PhoneBridgeEvents;
  wsFactory?: LiveWsFactory;
  log?: (msg: string) => void;
};

function dataText(d: Buffer | string): string {
  return typeof d === "string" ? d : d.toString("utf8");
}

export class GeminiLivePhoneBridge {
  private ws: LiveWsLike | null = null;
  private ready = false;
  private closedByUs = false;
  private model: string | null = null;
  private resumeHandle: string | null = null;
  private reconnects = 0;
  private readonly up = new MulawToPcm16k();
  private readonly down = new Pcm24kToMulaw8k();
  private inBuf: Uint8Array[] = [];
  private inBufBytes = 0;
  private pendingInput: Buffer[] = [];
  private pendingInputBytes = 0;
  private outBuf: Uint8Array[] = [];
  private outBufBytes = 0;
  private playedInTurn = 0;
  private endAfterTurn = false;
  private readonly apiKey: string;
  private readonly models: string[];
  private readonly prompt: string;
  private readonly wsFactory: LiveWsFactory;
  private readonly log: (msg: string) => void;

  constructor(private readonly opts: PhoneBridgeOpts) {
    this.apiKey = (opts.apiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
    this.models = opts.models?.length ? opts.models : livePhoneModels();
    this.prompt = buildPhoneLivePrompt(opts.context ?? null);
    this.wsFactory = opts.wsFactory ?? ((url) => new WebSocket(url) as unknown as LiveWsLike);
    this.log = opts.log ?? ((m) => console.log("[sahara-gateway] gemini-live " + m));
  }

  get isReady(): boolean {
    return this.ready && this.ws?.readyState === 1;
  }
  get activeModel(): string | null {
    return this.model;
  }

  /** Connect, trying each model in turn. Resolves with the model, rejects if none answered in time. */
  async connect(): Promise<string> {
    if (!this.apiKey) throw new Error("gemini_live_no_key");
    const started = Date.now();
    let lastErr = "no_models";
    for (const model of this.models) {
      if (Date.now() - started > CONNECT_BUDGET_MS) break;
      try {
        await this.openSocket(model);
        this.model = model;
        this.log("connected model=" + model + " in " + (Date.now() - started) + "ms");
        return model;
      } catch (err) {
        lastErr = err instanceof Error ? err.message : String(err);
        this.log("model " + model + " failed: " + lastErr);
      }
    }
    throw new Error("gemini_live_connect_failed:" + lastErr);
  }

  private openSocket(model: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const ws = this.wsFactory(LIVE_WS_URL + "?key=" + encodeURIComponent(this.apiKey));
      this.ws = ws;
      const fail = (why: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (this.ws === ws) this.ws = null;
        try {
          ws.close();
        } catch {
          /* ignore */
        }
        reject(new Error(why));
      };
      const timer = setTimeout(() => fail("setup_timeout"), SETUP_TIMEOUT_MS);
      ws.on("open", () => ws.send(JSON.stringify(buildLiveSetup(model, this.prompt, this.resumeHandle))));
      ws.on("error", () => {
        /* surfaced through close */
      });
      ws.on("close", (code) => {
        const wasReady = this.ready && this.ws === ws;
        if (!settled) return fail("closed_" + code);
        if (this.ws !== ws) return;
        this.ws = null;
        this.ready = false;
        if (!this.closedByUs && wasReady) void this.onUnexpectedClose("closed_" + code);
      });
      ws.on("message", (data) => {
        let m: Record<string, unknown>;
        try {
          m = JSON.parse(dataText(data)) as Record<string, unknown>;
        } catch {
          return;
        }
        if (m.setupComplete) {
          this.ready = true;
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            this.flushPendingInput();
            resolve();
          }
          return;
        }
        if (settled) this.dispatch(m);
      });
    });
  }

  private async onUnexpectedClose(reason: string): Promise<void> {
    if (this.closedByUs) return;
    this.log("socket lost (" + reason + ")");
    if (this.reconnects < 1) {
      this.reconnects += 1;
      try {
        await this.connect();
        this.log("resumed after drop");
        return;
      } catch {
        /* fall through */
      }
    }
    this.opts.events?.onLost?.(reason);
  }

  private dispatch(m: Record<string, unknown>): void {
    const sc = m.serverContent as
      | {
          modelTurn?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] };
          inputTranscription?: { text?: string };
          interrupted?: boolean;
          turnComplete?: boolean;
          generationComplete?: boolean;
        }
      | undefined;
    if (sc) {
      if (sc.interrupted) this.interrupt();
      for (const p of sc.modelTurn?.parts ?? []) {
        const d = p.inlineData;
        if (d?.data && (d.mimeType ?? "audio/pcm").startsWith("audio/")) this.onModelAudio(d.data);
      }
      if (sc.inputTranscription?.text) this.onCallerText(sc.inputTranscription.text);
      if (sc.turnComplete || sc.generationComplete) {
        this.flushOut();
        this.playedInTurn = 0;
        if (sc.turnComplete && this.endAfterTurn) {
          this.endAfterTurn = false;
          this.opts.events?.onEndRequested?.();
        }
      }
    }
    const tc = m.toolCall as { functionCalls?: unknown } | undefined;
    if (tc) {
      const calls = parseToolCalls(tc.functionCalls);
      if (calls.length) {
        this.send({
          toolResponse: { functionResponses: calls.map((c) => ({ id: c.id, name: c.name, response: { ok: true } })) },
        });
        if (calls.some((c) => c.name === "end_session")) this.endAfterTurn = true;
        this.opts.events?.onToolCalls?.(calls);
      }
    }
    const sr = m.sessionResumptionUpdate as { newHandle?: string; resumable?: boolean } | undefined;
    if (sr?.newHandle && sr.resumable !== false) this.resumeHandle = sr.newHandle;
  }

  private onCallerText(text: string): void {
    const s = detectSafety(text);
    if (s.kind === "stop") this.opts.events?.onSafety?.("stop", false, text);
    else if (s.kind === "pain" && s.severe) this.opts.events?.onSafety?.("pain", true, text);
  }

  /** Model audio (base64 PCM16 24 kHz) → μ-law 8 kHz, chunked to carrier plays. */
  private onModelAudio(b64: string): void {
    const raw = Buffer.from(b64, "base64");
    const ulaw = this.down.convertBytes(raw);
    if (!ulaw.length) return;
    this.outBuf.push(ulaw);
    this.outBufBytes += ulaw.length;
    const threshold = this.playedInTurn === 0 ? FIRST_PLAY_BYTES : NEXT_PLAY_BYTES;
    if (this.outBufBytes >= threshold) this.flushOut();
  }

  private flushOut(): void {
    if (this.outBufBytes === 0) return;
    const merged = Buffer.concat(this.outBuf.map((b) => Buffer.from(b)));
    this.outBuf = [];
    this.outBufBytes = 0;
    this.playedInTurn += 1;
    this.opts.carrier.play({ kind: "pcm", encoding: "mulaw8k", payload: merged });
  }

  /** Barge-in: caller spoke over the model. Drop buffered audio and tell the carrier to flush its queue. */
  interrupt(): void {
    this.outBuf = [];
    this.outBufBytes = 0;
    this.playedInTurn = 0;
    this.down.reset();
    this.opts.carrier.clearAudio();
  }

  /** One carrier frame of caller audio (μ-law 8 kHz). */
  pushMulaw(frame: Uint8Array): void {
    this.inBuf.push(frame);
    this.inBufBytes += frame.length;
    if (this.inBufBytes < SEND_AUDIO_MIN_BYTES) return;
    const merged = new Uint8Array(this.inBufBytes);
    let o = 0;
    for (const f of this.inBuf) {
      merged.set(f, o);
      o += f.length;
    }
    this.inBuf = [];
    this.inBufBytes = 0;
    const pcm = this.up.convert(merged);
    const bytes = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength);
    if (this.isReady) {
      this.sendAudio(bytes);
    } else {
      this.pendingInput.push(Buffer.from(bytes));
      this.pendingInputBytes += bytes.length;
      while (this.pendingInputBytes > MAX_PENDING_INPUT_BYTES && this.pendingInput.length > 1) {
        this.pendingInputBytes -= this.pendingInput.shift()!.length;
      }
    }
  }

  private flushPendingInput(): void {
    const q = this.pendingInput;
    this.pendingInput = [];
    this.pendingInputBytes = 0;
    for (const b of q) this.sendAudio(b);
  }

  private sendAudio(pcm16kLe: Buffer): void {
    this.send({ realtimeInput: { audio: { data: pcm16kLe.toString("base64"), mimeType: "audio/pcm;rate=16000" } } });
  }

  sendText(text: string): void {
    this.send({ realtimeInput: { text } });
  }

  private send(obj: unknown): void {
    if (this.ws && this.ws.readyState === 1) {
      try {
        this.ws.send(JSON.stringify(obj));
      } catch {
        /* socket closing */
      }
    }
  }

  close(): void {
    this.closedByUs = true;
    this.ready = false;
    const ws = this.ws;
    this.ws = null;
    this.outBuf = [];
    this.inBuf = [];
    this.pendingInput = [];
    if (ws) {
      try {
        ws.close(1000, "call_ended");
      } catch {
        /* ignore */
      }
    }
  }
}
