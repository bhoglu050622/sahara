/**
 * Voice call transport for the browser call screen (WP-12 / WP-18).
 * Local mode runs the engine in-tab; gateway connects to services/voice-gateway over WSS.
 */

import type { GatewayMirrorEvent, GatewayMirrorHandler } from "@/lib/voice/gateway-mirror";

export type { GatewayMirrorEvent, GatewayMirrorHandler };

export type CallScreenMode = "local" | "gateway" | "monitor";

export const GATEWAY_L2_FALLBACK_MESSAGE =
  "Voice gateway unreachable — continuing on local engine (L2). Cached clips and keypad still work.";

/** WS must open or we fall back to L2 without showing an error surface. */
export const GATEWAY_CONNECT_TIMEOUT_MS = 3000;

export interface CallTransport {
  readonly mode: CallScreenMode;
  connect(): void;
  disconnect(): void;
  sendDtmf?(key: string): void;
  sendUtterance?(text: string, alternatives?: string[]): void;
  sendHangup?(): void;
}

/** In-browser engine — no network (demo ladder L2). */
export class LocalCallTransport implements CallTransport {
  readonly mode = "local" as const;
  connect() {}
  disconnect() {}
}

export type GatewayTransportOptions = {
  url: string;
  onEvent: GatewayMirrorHandler;
  /** Called when the socket drops mid-call — presenter should switch to L2. */
  onFallback?: (reason: string) => void;
  /** Optional 16 kHz mic streamer (browser only). */
  mic?: PcmMicCapture;
};

/** WebSocket bridge to services/voice-gateway (`/browser` or `/fake` WSS). */
export class GatewayCallTransport implements CallTransport {
  readonly mode = "gateway" as const;
  private ws: WebSocket | null = null;
  private intentionalClose = false;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly opts: GatewayTransportOptions) {}

  connect() {
    if (typeof WebSocket === "undefined") {
      this.opts.onFallback?.(GATEWAY_L2_FALLBACK_MESSAGE);
      return;
    }
    this.intentionalClose = false;
    try {
      this.ws = new WebSocket(this.opts.url);
      this.connectTimer = setTimeout(() => {
        if (this.intentionalClose || !this.ws) return;
        const open = typeof WebSocket !== "undefined" ? WebSocket.OPEN : 1;
        if (this.ws.readyState !== open) {
          this.intentionalClose = true;
          try {
            this.ws.close();
          } catch {
            /* ignore */
          }
          this.opts.onFallback?.(GATEWAY_L2_FALLBACK_MESSAGE);
        }
      }, GATEWAY_CONNECT_TIMEOUT_MS);
      this.ws.addEventListener("open", () => {
        if (this.connectTimer) clearTimeout(this.connectTimer);
        this.connectTimer = null;
        void this.opts.mic?.start((pcm) => this.sendPcm16k(pcm));
      });
      this.ws.addEventListener("message", (ev) => {
        try {
          const data = JSON.parse(String(ev.data)) as GatewayMirrorEvent;
          this.opts.onEvent(data);
        } catch {
          /* ignore malformed */
        }
      });
      this.ws.addEventListener("error", () => {
        if (!this.intentionalClose) this.opts.onFallback?.(GATEWAY_L2_FALLBACK_MESSAGE);
      });
      this.ws.addEventListener("close", () => {
        void this.opts.mic?.stop();
        if (!this.intentionalClose) this.opts.onFallback?.(GATEWAY_L2_FALLBACK_MESSAGE);
      });
    } catch {
      this.opts.onFallback?.(GATEWAY_L2_FALLBACK_MESSAGE);
    }
  }

  disconnect() {
    this.intentionalClose = true;
    if (this.connectTimer) clearTimeout(this.connectTimer);
    this.connectTimer = null;
    void this.opts.mic?.stop();
    this.ws?.close();
    this.ws = null;
  }

  private sendJson(body: Record<string, unknown>) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(body));
  }

  sendDtmf(key: string) {
    this.sendJson({ type: "dtmf", digit: key });
  }

  sendUtterance(text: string, alternatives: string[] = []) {
    this.sendJson({ type: "utterance", text, alternatives });
  }

  sendPcm16k(pcm: Int16Array) {
    const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
    this.sendJson({ type: "pcm16k", payload: btoa(binary) });
  }

  sendHangup() {
    this.sendJson({ type: "hangup" });
  }
}

/** SSE mirror of a live PSTN call for judge mode. */
export class MonitorCallTransport implements CallTransport {
  readonly mode = "monitor" as const;
  private source: EventSource | null = null;

  constructor(
    private readonly sseUrl: string,
    private readonly onEvent: GatewayMirrorHandler,
  ) {}

  connect() {
    if (typeof EventSource === "undefined") return;
    try {
      this.source = new EventSource(this.sseUrl);
      this.source.onmessage = (ev) => {
        try {
          this.onEvent(JSON.parse(ev.data) as GatewayMirrorEvent);
        } catch {
          /* ignore */
        }
      };
    } catch {
      this.onEvent({
        type: "transcript",
        speaker: "sahara",
        text: "Monitor mock: waiting for live call stream…",
        at: 0,
      });
    }
  }

  disconnect() {
    this.source?.close();
    this.source = null;
  }
}

/** 16 kHz mono PCM capture via AudioWorklet (echo cancellation on). */
export class PcmMicCapture {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private worklet: AudioWorkletNode | null = null;

  async start(onFrame: (pcm: Int16Array) => void): Promise<void> {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
    });
    this.ctx = new AudioContext({ sampleRate: 16000, latencyHint: "interactive" });
    await this.ctx.audioWorklet.addModule("/pcm-capture-processor.js");
    const source = this.ctx.createMediaStreamSource(this.stream);
    this.worklet = new AudioWorkletNode(this.ctx, "pcm-capture-processor");
    this.worklet.port.onmessage = (ev: MessageEvent<ArrayBuffer>) => {
      onFrame(new Int16Array(ev.data));
    };
    source.connect(this.worklet);
  }

  async stop(): Promise<void> {
    this.worklet?.disconnect();
    this.worklet = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    await this.ctx?.close();
    this.ctx = null;
  }
}

export type CreateCallTransportOpts = {
  gatewayUrl?: string;
  onFallback?: (reason: string) => void;
  enableMic?: boolean;
};

export function createCallTransport(
  mode: CallScreenMode,
  handlers: GatewayMirrorHandler,
  opts: CreateCallTransportOpts = {},
): CallTransport {
  if (mode === "gateway") {
    const url =
      opts.gatewayUrl ??
      process.env.NEXT_PUBLIC_SAHARA_GATEWAY_WS_URL ??
      "wss://localhost:0/mock-gateway";
    const mic = opts.enableMic ? new PcmMicCapture() : undefined;
    return new GatewayCallTransport({ url, onEvent: handlers, onFallback: opts.onFallback, mic });
  }
  if (mode === "monitor") {
    const url = process.env.NEXT_PUBLIC_SAHARA_MONITOR_SSE_URL ?? "/api/calls/monitor/stream";
    return new MonitorCallTransport(url, handlers);
  }
  return new LocalCallTransport();
}

/** Fetch a signed browser-gateway WSS URL from the web app (session required). */
export async function fetchGatewayStreamUrl(input: {
  elderId: string;
  persona: string;
}): Promise<{ wsUrl: string; callId: string } | null> {
  const res = await fetch("/api/demo/gateway-stream", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) return null;
  return (await res.json()) as { wsUrl: string; callId: string };
}