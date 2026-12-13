import { LIVE_WS_BASE, clientLiveSetup, type LiveModel } from "./config";
import { parseToolCalls, type LiveToolCall } from "./tools";

export type LiveClientEvents = {
  onReady?: () => void;
  onAudio?: (base64Pcm24k: string) => void;
  onOutputText?: (text: string) => void;
  onInputText?: (text: string) => void;
  onToolCalls?: (calls: LiveToolCall[]) => void;
  onInterrupted?: () => void;
  onTurnComplete?: () => void;
  onResumeHandle?: (handle: string) => void;
  onGoAway?: (timeLeft?: string) => void;
  onClose?: (code: number, reason: string, wasReady: boolean) => void;
};

type WsLike = {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onclose: ((ev: { code: number; reason: string }) => void) | null;
  onerror: ((ev: unknown) => void) | null;
};

export type WsFactory = (url: string) => WsLike;

async function dataToText(data: unknown): Promise<string> {
  if (typeof data === "string") return data;
  if (data && typeof (data as Blob).text === "function") return (data as Blob).text();
  if (data instanceof ArrayBuffer) return new TextDecoder().decode(data);
  if (ArrayBuffer.isView(data)) return new TextDecoder().decode(data as ArrayBufferView);
  return String(data);
}

/** Minimal zero-dependency Gemini Multimodal Live client over an ephemeral token. */
export class GeminiLiveClient {
  private ws: WsLike | null = null;
  private ready = false;
  readonly model: LiveModel;

  constructor(
    model: LiveModel,
    private readonly events: LiveClientEvents,
    private readonly wsFactory: WsFactory = (u) => new WebSocket(u) as unknown as WsLike,
  ) {
    this.model = model;
  }

  get isReady() {
    return this.ready && this.ws?.readyState === 1;
  }

  connect(token: string, resumeHandle?: string | null, wsUrl: string = LIVE_WS_BASE): Promise<void> {
    return new Promise((resolve, reject) => {
      const ws = this.wsFactory(wsUrl + "?access_token=" + encodeURIComponent(token));
      this.ws = ws;
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error("live_setup_timeout"));
          try {
            ws.close();
          } catch {
            /* ignore */
          }
        }
      }, 6_000);
      ws.onopen = () => ws.send(JSON.stringify(clientLiveSetup(this.model, resumeHandle)));
      ws.onerror = () => undefined;
      ws.onclose = (ev) => {
        clearTimeout(timer);
        const wasReady = this.ready;
        this.ready = false;
        if (!settled) {
          settled = true;
          reject(new Error("live_closed_" + ev.code + (ev.reason ? ":" + ev.reason.slice(0, 120) : "")));
        }
        if (this.ws === ws) this.ws = null;
        this.events.onClose?.(ev.code, ev.reason, wasReady);
      };
      ws.onmessage = (ev) => {
        void dataToText(ev.data).then((txt) => {
          let m: Record<string, unknown>;
          try {
            m = JSON.parse(txt) as Record<string, unknown>;
          } catch {
            return;
          }
          if (m.setupComplete) {
            this.ready = true;
            clearTimeout(timer);
            if (!settled) {
              settled = true;
              resolve();
            }
            this.events.onReady?.();
          }
          this.dispatch(m);
        });
      };
    });
  }

  private dispatch(m: Record<string, unknown>) {
    const sc = m.serverContent as
      | {
          modelTurn?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] };
          outputTranscription?: { text?: string };
          inputTranscription?: { text?: string };
          interrupted?: boolean;
          turnComplete?: boolean;
        }
      | undefined;
    if (sc) {
      if (sc.interrupted) this.events.onInterrupted?.();
      for (const p of sc.modelTurn?.parts ?? []) {
        if (p.inlineData?.data && (p.inlineData.mimeType ?? "").startsWith("audio/")) this.events.onAudio?.(p.inlineData.data);
      }
      if (sc.outputTranscription?.text) this.events.onOutputText?.(sc.outputTranscription.text);
      if (sc.inputTranscription?.text) this.events.onInputText?.(sc.inputTranscription.text);
      if (sc.turnComplete) this.events.onTurnComplete?.();
    }
    const tc = m.toolCall as { functionCalls?: unknown } | undefined;
    if (tc) {
      const calls = parseToolCalls(tc.functionCalls);
      if (calls.length) this.events.onToolCalls?.(calls);
    }
    const sr = m.sessionResumptionUpdate as { newHandle?: string; resumable?: boolean } | undefined;
    if (sr?.newHandle && sr.resumable !== false) this.events.onResumeHandle?.(sr.newHandle);
    const ga = m.goAway as { timeLeft?: string } | undefined;
    if (ga) this.events.onGoAway?.(ga.timeLeft);
  }

  private send(obj: unknown) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj));
  }

  sendAudio(base64Pcm16k: string) {
    if (this.ready) this.send({ realtimeInput: { audio: { data: base64Pcm16k, mimeType: "audio/pcm;rate=16000" } } });
  }

  sendFrame(base64Jpeg: string) {
    if (this.ready) this.send({ realtimeInput: { video: { data: base64Jpeg, mimeType: "image/jpeg" } } });
  }

  sendText(text: string) {
    if (this.ready) this.send({ realtimeInput: { text } });
  }

  sendToolResponses(calls: LiveToolCall[], result: Record<string, unknown> = { ok: true }) {
    this.send({ toolResponse: { functionResponses: calls.map((c) => ({ id: c.id, name: c.name, response: result })) } });
  }

  close() {
    this.ready = false;
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onclose = null;
      try {
        ws.close(1000, "client_close");
      } catch {
        /* ignore */
      }
    }
  }
}
