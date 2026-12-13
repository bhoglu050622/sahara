import type { CallStartMeta, CarrierPort } from "../carriers/types";
import type { SttAdapter } from "../stt/types";
import type { FlowInput } from "@/v3/contracts";
import type { LiveToolCall } from "@/v4/live/tools";
import { fetchCallContext } from "../web-client";
import { GeminiLivePhoneBridge, geminiLiveConfigured, geminiLiveForced, type PhoneBridgeEvents } from "./gemini-live-phone";
import { fallbackKickoff, primaryKickoff, type PhoneLiveContext } from "./phone-prompt";

/** What the controller needs from a call runner. Only V3CallRunner supports the mid-call fallback. */
export interface ControllableRunner {
  begin(meta: CallStartMeta, carrier: CarrierPort, stt: SttAdapter): Promise<void>;
  onMedia(frame: Uint8Array): void;
  onDtmf(digit: string): void;
  onHangup(arg?: boolean): Promise<void> | void;
  beginSuspended?(meta: CallStartMeta, carrier: CarrierPort): Promise<void>;
  suspendForFallback?(): void;
  forwardToFlow?(input: FlowInput): Promise<void>;
  forwardEvent?(kind: string, data: Record<string, unknown>): Promise<void>;
}

export type VoiceControllerDeps = {
  carrier: CarrierPort;
  runner: ControllableRunner;
  stt: SttAdapter;
  /** Demo/sim calls with scripted STT never use Gemini Live. */
  scripted: boolean;
  env?: Record<string, string | undefined>;
  bridgeFactory?: (opts: { carrier: CarrierPort; context: PhoneLiveContext | null; events: PhoneBridgeEvents }) => GeminiLivePhoneBridge;
  loadContext?: (elderId: string) => Promise<PhoneLiveContext | null>;
  log?: (m: string) => void;
};

const MAX_BUFFERED_FRAMES = 150; // ~3 s of 20 ms frames while Gemini Live connects
const CONTEXT_TIMEOUT_MS = 1_500;
const RETRY_COOLDOWN_MS = 15_000;
const END_HANGUP_DELAY_MS = 6_000;
const LIVE_CALL_CAP_MS = 15 * 60_000;
const SAFETY_FORWARD_COOLDOWN_MS = 20_000;

async function defaultLoadContext(elderId: string): Promise<PhoneLiveContext | null> {
  try {
    const c = await fetchCallContext(elderId);
    return { name: c.name, salutation: c.salutation, callLocale: c.callLocale, condition: c.condition, familyName: c.familyName };
  } catch {
    return null;
  }
}

/**
 * Chooses the voice pipeline for one Vobiz call.
 *  - Default (healthy): Sarvam Saaras STT → Gemini Flash brain → Sarvam Bulbul TTS, exactly as before.
 *  - SAHARA_VOICE_PROVIDER=gemini-live, or no usable STT while live: Gemini Live from the first second.
 *  - Sarvam STT failure / TTS failure mid-call: connect Gemini Live first, then hand the line over (never a silent gap).
 * If Gemini Live cannot connect, the call just stays on (or returns to) the primary pipeline.
 */
export class VoiceProviderController {
  private mode: "primary" | "connecting" | "live" = "primary";
  private bridge: GeminiLivePhoneBridge | null = null;
  private meta: CallStartMeta | null = null;
  private hungUp = false;
  private fallbackBusy = false;
  private lastAttemptAt = 0;
  private buffered: Uint8Array[] = [];
  private contextPromise: Promise<PhoneLiveContext | null> | null = null;
  private capTimer: ReturnType<typeof setTimeout> | null = null;
  private endTimer: ReturnType<typeof setTimeout> | null = null;
  private lastSafetyForwardAt = 0;
  private readonly env: Record<string, string | undefined>;
  private readonly log: (m: string) => void;

  constructor(private readonly d: VoiceControllerDeps) {
    this.env = d.env ?? process.env;
    this.log = d.log ?? ((m) => console.log("[sahara-gateway] voice " + m));
  }

  get liveAvailable(): boolean {
    return !this.d.scripted && geminiLiveConfigured(this.env);
  }
  get currentMode(): "primary" | "connecting" | "live" {
    return this.mode;
  }

  start(meta: CallStartMeta): void {
    this.meta = meta;
    this.d.stt.onFailure?.((reason) => void this.fallback("stt_" + reason));
    if (this.liveAvailable) this.contextPromise = (this.d.loadContext ?? defaultLoadContext)(meta.elderId);

    const forced = geminiLiveForced(this.env);
    const noStt = this.env.SAHARA_MODE?.trim() === "live" && this.d.stt.name === "stub";
    if (this.liveAvailable && (forced || noStt) && this.d.runner.beginSuspended) {
      this.log(forced ? "SAHARA_VOICE_PROVIDER=gemini-live: starting on Gemini Live" : "no STT provider configured: starting on Gemini Live");
      void this.startLiveFirst(meta);
      return;
    }
    void this.d.runner.begin(meta, this.d.carrier, this.d.stt);
  }

  private async startLiveFirst(meta: CallStartMeta): Promise<void> {
    this.mode = "connecting";
    const bridge = await this.connectBridge();
    if (this.hungUp) {
      bridge?.close();
      return;
    }
    if (!bridge) {
      this.log("Gemini Live unavailable: using the standard pipeline");
      this.mode = "primary";
      await this.d.runner.begin(meta, this.d.carrier, this.d.stt);
      for (const f of this.buffered.splice(0)) this.d.runner.onMedia(f);
      return;
    }
    this.activate(bridge);
    void this.d.runner.beginSuspended?.(meta, this.d.carrier);
    bridge.sendText(primaryKickoff());
  }

  /** Called by the runner/STT when the Sarvam pipeline breaks. Safe to call repeatedly. */
  async fallback(reason: string, pendingLine?: string): Promise<void> {
    if (this.hungUp || this.mode !== "primary" || this.fallbackBusy) return;
    if (!this.liveAvailable || !this.d.runner.suspendForFallback) return;
    if (Date.now() - this.lastAttemptAt < RETRY_COOLDOWN_MS && this.lastAttemptAt !== 0) return;
    this.fallbackBusy = true;
    this.lastAttemptAt = Date.now();
    this.log("primary pipeline failed (" + reason + "): switching to Gemini Live");
    try {
      const bridge = await this.connectBridge();
      if (!bridge) return;
      if (this.hungUp || this.mode !== "primary") {
        bridge.close();
        return;
      }
      this.d.runner.suspendForFallback();
      this.d.carrier.clearAudio();
      this.activate(bridge);
      bridge.sendText(fallbackKickoff(reason, pendingLine));
    } finally {
      this.fallbackBusy = false;
    }
  }

  onPrimaryTtsFailure(err: unknown, line: string): void {
    const msg = err instanceof Error ? err.message : String(err);
    void this.fallback("tts_failed:" + msg.slice(0, 60), line);
  }

  private async connectBridge(): Promise<GeminiLivePhoneBridge | null> {
    const context = this.contextPromise
      ? await Promise.race([this.contextPromise, new Promise<null>((r) => setTimeout(() => r(null), CONTEXT_TIMEOUT_MS))])
      : null;
    const events = this.bridgeEvents();
    const bridge = this.d.bridgeFactory
      ? this.d.bridgeFactory({ carrier: this.d.carrier, context, events })
      : new GeminiLivePhoneBridge({ carrier: this.d.carrier, context, events });
    try {
      await bridge.connect();
      return bridge;
    } catch (err) {
      this.log("Gemini Live connect failed: " + (err instanceof Error ? err.message : String(err)).slice(0, 160));
      bridge.close();
      return null;
    }
  }

  private activate(bridge: GeminiLivePhoneBridge): void {
    this.bridge = bridge;
    this.mode = "live";
    for (const f of this.buffered.splice(0)) bridge.pushMulaw(f);
    this.capTimer = setTimeout(() => this.d.carrier.hangup(), LIVE_CALL_CAP_MS);
    (this.capTimer as { unref?: () => void }).unref?.();
  }

  private bridgeEvents(): PhoneBridgeEvents {
    return {
      onToolCalls: (calls) => void this.handleTools(calls),
      onSafety: (kind, severe, text) => this.handleSafety(kind, severe, text),
      onEndRequested: () => {
        void this.d.runner.forwardEvent?.("session.end_requested", { reason: "gemini_live" });
        if (this.endTimer) clearTimeout(this.endTimer);
        this.endTimer = setTimeout(() => this.d.carrier.hangup(), END_HANGUP_DELAY_MS);
      },
      onLost: (reason) => {
        this.log("Gemini Live lost mid-call (" + reason + "): ending call");
        this.d.carrier.hangup();
      },
    };
  }

  private async handleTools(calls: LiveToolCall[]): Promise<void> {
    for (const c of calls) {
      if (c.name === "report_pain") {
        void this.d.runner.forwardEvent?.("pain.reported", { level: c.args.level, where: c.args.where ?? null, source: "gemini_live" });
        if (c.args.level === "bahut") void this.forwardStop();
      } else if (c.name === "log_rep") {
        void this.d.runner.forwardEvent?.("rep.voice_confirm", { n: c.args.n ?? null });
      } else if (c.name === "end_session") {
        void this.d.runner.forwardEvent?.("session.end_requested", { reason: c.args.reason ?? null });
      }
    }
  }

  private handleSafety(kind: "stop" | "pain", severe: boolean, text: string): void {
    this.bridge?.interrupt();
    if (kind === "pain" && severe) {
      void this.d.runner.forwardEvent?.("pain.reported", { level: "bahut", where: null, source: "gemini_live_safety" });
    }
    void this.forwardStop();
    void text;
  }

  private async forwardStop(): Promise<void> {
    const now = Date.now();
    if (now - this.lastSafetyForwardAt < SAFETY_FORWARD_COOLDOWN_MS) return;
    this.lastSafetyForwardAt = now;
    await this.d.runner.forwardToFlow?.({ type: "dtmf", digit: "9" });
  }

  onMedia(frame: Uint8Array): void {
    if (this.mode === "live") this.bridge?.pushMulaw(frame);
    else if (this.mode === "connecting") {
      this.buffered.push(frame);
      if (this.buffered.length > MAX_BUFFERED_FRAMES) this.buffered.shift();
    } else this.d.runner.onMedia(frame);
  }

  onDtmf(digit: string): void {
    if (this.mode === "live") {
      if (digit === "9" && this.bridge) {
        this.bridge.interrupt();
        this.bridge.sendText(
          "[STOP] He pressed 9 to stop. Say one calm line in the language he has been using: stop, sit back and rest. Then gently ask if he is okay.",
        );
        void this.forwardStop();
      }
      return;
    }
    if (this.mode === "primary") this.d.runner.onDtmf(digit);
  }

  async onHangup(): Promise<void> {
    this.hungUp = true;
    if (this.capTimer) clearTimeout(this.capTimer);
    if (this.endTimer) clearTimeout(this.endTimer);
    this.bridge?.close();
    this.bridge = null;
    await this.d.runner.onHangup(true);
  }
}
