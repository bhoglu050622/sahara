import type { Locale } from "@/lib/content/locales";
import WebSocket from "ws";
import { getSpendMeter } from "../spend-guard.js";
import { keytermsForLocale } from "./keyterms.js";
import { sarvamSttConfig } from "./locale-config.js";
import type { SttAdapter, SttHypothesis } from "./types.js";

const SARVAM_WS_BASE = "wss://api.sarvam.ai/speech-to-text-realtime/ws";
const FRAME_MS = 20;
const BYTES_PER_FRAME = 160; // 8 kHz μ-law mono
const SARVAM_CONNECT_TIMEOUT_MS = 6_000;
const SARVAM_FATAL_ERROR_RE = /(unauthori[sz]ed|forbidden|invalid.{0,12}(key|subscription)|api.?key|quota|insufficient|credit|balance|payment|rate.?limit|too many|\b(401|402|403|429)\b)/i;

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
  private failureHandler: ((reason: string) => void) | null = null;
  private failed = false;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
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

  onFailure(handler: (reason: string) => void): void {
    this.failureHandler = handler;
  }

  /** Fire the failure handler once per adapter (the call then moves to the Gemini Live fallback). */
  private fail(reason: string): void {
    if (this.failed) return;
    this.failed = true;
    console.warn(`[sahara-gateway] sarvam stt failure (${this.locale}): ${reason}`);
    this.clearConnectTimer();
    try {
      this.failureHandler?.(reason);
    } catch {
      /* never let fallback wiring take the call down */
    }
  }

  private clearConnectTimer(): void {
    if (this.connectTimer) clearTimeout(this.connectTimer);
    this.connectTimer = null;
  }

  reset(): void {
    this.closeSocket();
    this.failed = false;
    this.bytesIn = 0;
    this.streamStartWall = null;
    this.openSocket();
  }

  private openSocket(): void {
    if (!this.apiKey) return;
    const url = buildWsUrl(this.locale, this.model);
    const ws = this.connectWs(url, { "Api-Subscription-Key": this.apiKey });
    this.ws = ws;
    this.clearConnectTimer();
    this.connectTimer = setTimeout(() => {
      if (this.ws === ws && !this.opened) this.fail("connect_timeout");
    }, SARVAM_CONNECT_TIMEOUT_MS);
    (this.connectTimer as { unref?: () => void }).unref?.();
    if (process.env.SAHARA_STT_DEBUG) console.info(`[sahara-gateway] sarvam ws opening (${this.locale})`);
    ws.on("open", () => {
      this.opened = true;
      this.clearConnectTimer();
      if (process.env.SAHARA_STT_DEBUG) console.info(`[sahara-gateway] sarvam ws open (${this.locale})`);
    });
    ws.on("message", (buf) => this.onMessage(buf.toString()));
    ws.on("close", (code?: number) => {
      const unexpected = this.ws === ws; // closeSocket() clears this.ws first on a deliberate close
      this.opened = false;
      if (unexpected) this.fail("closed_" + (code ?? "unknown"));
      if (process.env.SAHARA_STT_DEBUG) console.info(`[sahara-gateway] sarvam ws closed (${this.locale}) code=${code}`);
    });
    ws.on("error", () => {
      const unexpected = this.ws === ws;
      this.opened = false;
      if (unexpected) this.fail("socket_error");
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
      const detail = JSON.stringify(evt.payload).slice(0, 200);
      console.warn(`[sahara-gateway] sarvam stt error (${this.locale}):`, detail);
      // Auth / credit / quota errors will not heal mid-call; one-off glitches stay with Sarvam.
      if (SARVAM_FATAL_ERROR_RE.test(detail)) this.fail("fatal_error");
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
    this.clearConnectTimer();
    this.closeSocket();
    const seconds = (this.bytesIn / BYTES_PER_FRAME) * (FRAME_MS / 1000);
    if (seconds > 0) getSpendMeter().recordSttSeconds(seconds);
    this.handler = null;
  }
}