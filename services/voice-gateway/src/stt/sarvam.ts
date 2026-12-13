import type { Locale } from "@/lib/content/locales";
import WebSocket from "ws";
import { getSpendMeter } from "../spend-guard.js";
import { keytermsForLocale } from "./keyterms.js";
import { sarvamSttConfig } from "./locale-config.js";
import type { SttAdapter, SttHypothesis } from "./types.js";

const SARVAM_WS_BASE = "wss://api.sarvam.ai/speech-to-text-realtime/ws";
const FRAME_MS = 20;
const BYTES_PER_FRAME = 160; // 8 kHz μ-law mono

export type SarvamWsLike = {
  readyState: number;
  send(data: string): void;
  close(): void;
  on(event: "open", handler: () => void): void;
  on(event: "message", handler: (data: Buffer) => void): void;
  on(event: "close", handler: (code?: number) => void): void;
  on(event: "error", handler: () => void): void;
};

export type SarvamWsFactory = (url: string, headers: Record<string, string>) => SarvamWsLike;

/** "auto" → Sarvam saaras auto language detection; any BCP-47 code pins it; unset → call locale. */
export function sttLanguageOverride(env: Record<string, string | undefined> = process.env): string | null {
  const v = env.SARVAM_STT_LANGUAGE?.trim();
  if (!v) return null;
  return v;
}

function buildWsUrl(locale: Locale, model: string): string {
  const cfg = sarvamSttConfig(locale);
  const params = new URLSearchParams({
    model,
    // SARVAM_STT_LANGUAGE=auto → saaras auto language detection; default pins the call locale.
    language_code: sttLanguageOverride() ?? cfg.language_code,
    mode: cfg.mode,
    stream_type: cfg.stream_type,
    endpointing: "vad",
    encoding: "mulaw",
    sample_rate: "8000",
    keyterms: JSON.stringify(keytermsForLocale(locale)),
  });
  return `${SARVAM_WS_BASE}?${params.toString()}`;
}

function parseServerEvent(raw: string): { type: string; payload: Record<string, unknown> } | null {
  try {
    const msg = JSON.parse(raw) as { type?: string; event?: string; data?: Record<string, unknown> };
    const type = msg.type ?? msg.event ?? "";
    const payload = (msg.data ?? msg) as Record<string, unknown>;
    return type ? { type, payload } : null;
  } catch {
    return null;
  }
}

export class SarvamStt implements SttAdapter {
  readonly name = "sarvam";
  private handler: ((h: SttHypothesis) => void) | null = null;
  private ws: SarvamWsLike | null = null;
  private bytesIn = 0;
  /** Wall-clock ms when the first audio byte went to Sarvam; audio arrives in real time after that. */
  private streamStartWall: number | null = null;
  private opened = false;
  private readonly apiKey: string;
  private readonly locale: Locale;
  private readonly model: string;
  private readonly connectWs: SarvamWsFactory;

  constructor(
    locale: Locale,
    opts: { apiKey?: string; model?: string; connectWs?: SarvamWsFactory } = {},
  ) {
    this.locale = locale;
    this.apiKey = opts.apiKey ?? process.env.SARVAM_API_KEY ?? "";
    this.model = opts.model ?? process.env.SARVAM_STT_MODEL ?? "saaras:v4";
    this.connectWs = opts.connectWs ?? ((url, headers) => new WebSocket(url, { headers }) as unknown as SarvamWsLike);
  }

  reset(): void {
    this.closeSocket();
    this.bytesIn = 0;
    this.streamStartWall = null;
    this.openSocket();
  }

  private openSocket(): void {
    if (!this.apiKey) return;
    const url = buildWsUrl(this.locale, this.model);
    const ws = this.connectWs(url, { "Api-Subscription-Key": this.apiKey });
    this.ws = ws;
    if (process.env.SAHARA_STT_DEBUG) console.info(`[sahara-gateway] sarvam ws opening (${this.locale})`);
    ws.on("open", () => {
      this.opened = true;
      if (process.env.SAHARA_STT_DEBUG) console.info(`[sahara-gateway] sarvam ws open (${this.locale})`);
    });
    ws.on("message", (buf) => this.onMessage(buf.toString()));
    ws.on("close", (code?: number) => {
      this.opened = false;
      if (process.env.SAHARA_STT_DEBUG) console.info(`[sahara-gateway] sarvam ws closed (${this.locale}) code=${code}`);
    });
    ws.on("error", () => {
      this.opened = false;
    });
  }

  private closeSocket(): void {
    if (this.ws) {
      try {
        if (this.opened) this.ws.send(JSON.stringify({ event: "end" }));
      } catch {
        /* ignore */
      }
      this.ws.close();
    }
    this.ws = null;
    this.opened = false;
  }

  private onMessage(raw: string): void {
    const evt = parseServerEvent(raw);
    if (!evt) return;
    const t = evt.type.toLowerCase();
    if (t === "error") {
      console.warn(`[sahara-gateway] sarvam stt error (${this.locale}):`, JSON.stringify(evt.payload).slice(0, 200));
      return;
    }
    if (process.env.SAHARA_STT_DEBUG && t.includes("final")) {
      console.info(`[sahara-gateway] stt final (${this.locale}) bytesIn=${this.bytesIn}`);
    }
    if (t.includes("partial") || t === "transcript.partial") {
      const text = String(evt.payload.transcript ?? evt.payload.text ?? "");
      if (text) this.emit({ text, isFinal: false, confidence: 0.75 });
    }
    if (t.includes("final") || t === "transcript.final") {
      const text = String(evt.payload.transcript ?? evt.payload.text ?? "");
      const alts = evt.payload.alternatives;
      const alternatives = Array.isArray(alts)
        ? alts.map((a) => (typeof a === "string" ? a : String((a as { text?: string }).text ?? ""))).filter(Boolean)
        : undefined;
      const endS = Number(evt.payload.speech_end_s);
      const endOfSpeechLagMs =
        this.streamStartWall !== null && Number.isFinite(endS)
          ? Math.max(0, Date.now() - (this.streamStartWall + endS * 1000))
          : undefined;
      const lang = evt.payload.language_code ?? evt.payload.language;
      const language = typeof lang === "string" && lang ? lang : undefined;
      if (text) this.emit({ text, isFinal: true, confidence: 0.9, alternatives, endOfSpeechLagMs, language });
    }
  }

  private emit(h: SttHypothesis): void {
    this.handler?.(h);
  }

  pushAudio(frame: Uint8Array): void {
    if (!this.ws || !this.apiKey) return;
    if (process.env.SAHARA_STT_DEBUG && this.bytesIn === 0) console.info(`[sahara-gateway] first audio frame (${this.locale}) opened=${this.opened}`);
    if (this.streamStartWall === null && this.opened) this.streamStartWall = Date.now();
    this.bytesIn += frame.length;
    const audio = Buffer.from(frame).toString("base64");
  const payload = JSON.stringify({ event: "audio_input", audio });
    if (this.opened) this.ws.send(payload);
  }

  onHypothesis(handler: (h: SttHypothesis) => void): void {
    this.handler = handler;
  }

  close(): void {
    this.closeSocket();
    const seconds = (this.bytesIn / BYTES_PER_FRAME) * (FRAME_MS / 1000);
    if (seconds > 0) getSpendMeter().recordSttSeconds(seconds);
    this.handler = null;
  }
}