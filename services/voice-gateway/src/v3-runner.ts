import { isLocale, type Locale } from "@/lib/content";
import {
  CALM_CHECK_DELAY_MS,
  KEYS,
  type CallLang,
  type Digit,
  type ExpectKind,
  type FlowInput,
  type FlowOutput,
  type SayItem,
} from "@/v3/contracts";
import { renderPrompt } from "@/v3/domain/prompts";
import type { CarrierPort, CallStartMeta } from "./carriers/types";
import type { SttAdapter } from "./stt/types";
import { shouldStopOnInterim } from "./stop-spotter";
import {
  postGatewayCallEvent,
  postGatewayFlowInput,
  postGatewayFlowStart,
} from "./web-client";
import { readClipBytes } from "./tts/clips";
import { prewarmDynamicLines, synthesizeDynamicLine } from "./tts/bulbul";
import { accumulateRmsDb, moodFromUtterance, wordsPerSec } from "./mood-metrics";
import { detect } from "@/lib/conversation/safety/detect";
import { detectSafety, type TtsLocale } from "@/v4/live/lang";
import type { LiveToolCall } from "@/v4/live/tools";
import {
  GeminiBrain,
  isDeterministicTurn,
  phoneBrainMode,
  ttsLocaleToPackLocale,
  type PhoneBrainMode,
} from "./brain/gemini-brain";

const STOP_CLEAR_DEADLINE_MS = 300;
const SILENCE_TIMEOUT_MS = 8_000;

export type V3RunnerMetrics = {
  lastClearAudioAtMs: number | null;
  lastStopKeyAtMs: number | null;
  clearLatencyMs: number | null;
};

export type V3RunnerDeps = {
  startFlow?: typeof postGatewayFlowStart;
  deliverInput?: typeof postGatewayFlowInput;
  postEvent?: typeof postGatewayCallEvent;
  now?: () => number;
  /** Phone brain (Gemini Flash-Lite streaming). Default: built when SAHARA_PHONE_BRAIN resolves to cascade/live. */
  brain?: Pick<GeminiBrain, "respond" | "configured"> | null;
  brainMode?: PhoneBrainMode;
  synth?: typeof synthesizeDynamicLine;
  /** Sarvam Bulbul (or Azure) synthesis threw: the call can switch to the Gemini Live fallback. */
  onTtsFailure?: (err: unknown, line: string) => void;
  /** The web flow could not be started even after a retry: try the Gemini Live fallback (awaited). */
  onFlowStartFailure?: (err: unknown) => Promise<void> | void;
  /** Delay before retrying a failed flow start (tests use 0). */
  startRetryMs?: number;
};

export class V3CallRunner {
  private meta: CallStartMeta | null = null;
  private carrier: CarrierPort | null = null;
  private stt: SttAdapter | null = null;
  private locale: Locale = "hi";
  private callId = "";
  private expect: ExpectKind = "none";
  private ended = false;
  /** True once the Gemini Live fallback owns the call audio: this runner stays alive only to report the hangup to the flow. */
  private suspended = false;
  private bargeInStopped = false;
  private localStopPlayed = false;
  private calmTimer: ReturnType<typeof setTimeout> | null = null;
  private silenceTimer: ReturnType<typeof setTimeout> | null = null;
  private utteranceStartedAt = 0;
  private utteranceFrames: Uint8Array[] = [];
  private simMs = 0;
  private brainGen = 0;
  private history: string[] = [];
  /** Language Papa ji used last turn: the brain + Bulbul voice follow him turn by turn (mid-call switches). */
  private replyLocale: TtsLocale | null = null;
  private readonly brainMode: PhoneBrainMode;
  private readonly brain: Pick<GeminiBrain, "respond" | "configured"> | null;
  readonly metrics: V3RunnerMetrics = {
    lastClearAudioAtMs: null,
    lastStopKeyAtMs: null,
    clearLatencyMs: null,
  };

  constructor(private readonly deps: V3RunnerDeps = {}) {
    this.brainMode = deps.brainMode ?? phoneBrainMode();
    this.brain = deps.brain !== undefined ? deps.brain : this.brainMode === "clips" ? null : new GeminiBrain();
    if (this.brainMode === "live") console.info("[sahara-gateway] SAHARA_PHONE_BRAIN=live → cascade (Live phone bridge not shipped yet)");
  }

  private now(): number {
    return this.deps.now?.() ?? Date.now();
  }

  async begin(meta: CallStartMeta, carrier: CarrierPort, stt: SttAdapter): Promise<void> {
    this.meta = meta;
    this.carrier = carrier;
    this.stt = stt;
    this.callId = meta.callId;
    this.locale = isLocale(meta.persona ?? "") ? (meta.persona as Locale) : "hi";

    stt.reset();
    stt.onHypothesis((h) => void this.onSttHypothesis(h));

    // Latency: synthesize the opening + common prompts while the flow start round-trip is in flight.
    {
      const lang: CallLang = this.locale === "pa" ? "pa" : this.locale === "en-IN" ? "en" : "hi";
      const ids = ["v3.greet", "v3.ready", "v3.repeat", "v3.consent", "v3.stop", "v3.in30"] as const;
      const texts: string[] = [];
      for (const id of ids) {
        try {
          texts.push(renderPrompt(id, lang));
        } catch {
          /* prompt not in pack */
        }
      }
      try {
        if (!this.deps.synth) prewarmDynamicLines(this.locale, texts, { format: "ulaw" });
      } catch {
        /* prewarm is best-effort */
      }
    }

    const start = this.deps.startFlow ?? postGatewayFlowStart;
    let lastErr: unknown = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const { output } = await start({
          elderId: meta.elderId,
          carrier: "vobiz_stream",
          callId: meta.callId,
        });
        console.log("[sahara-gateway] v3 flow start ok: say=" + output.say.map((s) => s.promptId).join(",") + " phase=" + output.next.phase);
        await this.applyOutput(output);
        return;
      } catch (err) {
        lastErr = err;
        console.error("[sahara-gateway] v3 flow start failed (attempt " + attempt + "):", err instanceof Error ? err.message : String(err));
        if (attempt === 1) await new Promise((r) => setTimeout(r, this.deps.startRetryMs ?? 400));
        if (this.ended) return;
      }
    }
    // Never hang up on Papa ji because the web flow is unreachable: hand the call to Gemini Live if we can,
    // otherwise greet him from local clips and keep listening (inputs self-heal the flow via elderId).
    try {
      await this.deps.onFlowStartFailure?.(lastErr);
    } catch (err) {
      console.error("[sahara-gateway] flow-start fallback failed:", err instanceof Error ? err.message : String(err));
    }
    if (this.suspended || this.ended) return;
    console.warn("[sahara-gateway] v3 flow unavailable: greeting from local clips, call stays up");
    const planLang: CallLang = this.locale === "pa" ? "pa" : this.locale === "en-IN" ? "en" : "hi";
    this.expect = "yes_no";
    await this.playSay([
      { promptId: "v3.greet", text: renderPrompt("v3.greet", planLang) },
      { promptId: "v3.ready", text: renderPrompt("v3.ready", planLang) },
    ]);
    this.resetSilenceTimer();
  }

  /** Hand the call audio to the Gemini Live fallback. Idempotent; the flow still gets the hangup. */
  suspendForFallback(): void {
    if (this.suspended) return;
    this.suspended = true;
    this.brainGen += 1; // drop any Gemini sentences still synthesising
    this.clearTimers();
    this.stt?.close();
    this.stt = null;
  }

  get isSuspended(): boolean {
    return this.suspended;
  }

  /**
   * Gemini Live owns the call audio from the first second (SAHARA_VOICE_PROVIDER=gemini-live or no STT at all).
   * The deterministic flow is still registered with the web app (call record, events, family update on hangup),
   * but nothing it says is played.
   */
  async beginSuspended(meta: CallStartMeta, carrier: CarrierPort): Promise<void> {
    this.meta = meta;
    this.carrier = carrier;
    this.callId = meta.callId;
    this.locale = isLocale(meta.persona ?? "") ? (meta.persona as Locale) : "hi";
    this.suspended = true;
    const start = this.deps.startFlow ?? postGatewayFlowStart;
    try {
      const { output } = await start({ elderId: meta.elderId, carrier: "vobiz_stream", callId: meta.callId });
      this.expect = output.expect;
      console.log("[sahara-gateway] v3 flow registered for Gemini Live call phase=" + output.next.phase);
    } catch (err) {
      console.error("[sahara-gateway] v3 flow start failed (live call continues):", err instanceof Error ? err.message : String(err));
    }
  }

  /** Report an input to the flow (STOP key, hangup) without playing whatever it answers. */
  async forwardToFlow(input: FlowInput): Promise<void> {
    const send = this.deps.deliverInput ?? postGatewayFlowInput;
    try {
      await send(this.callId, input, "vobiz_stream", this.meta?.elderId);
    } catch (err) {
      console.error("[sahara-gateway] v3 flow forward failed:", err instanceof Error ? err.message : String(err));
    }
  }

  /** Post a call event (pain.reported, rep.voice_confirm, session.end_requested) on behalf of the live bridge. */
  async forwardEvent(kind: string, data: Record<string, unknown>): Promise<void> {
    await (this.deps.postEvent ?? postGatewayCallEvent)({ callId: this.callId, carrier: "vobiz_stream", kind, data });
  }

  onMedia(frame: Uint8Array): void {
    if (this.suspended) return;
    if (this.utteranceStartedAt === 0) this.utteranceStartedAt = this.now();
    this.utteranceFrames.push(frame);
    this.stt?.pushAudio(frame);
  }

  onDtmf(digit: string): void {
    this.simMs += 20;
    this.stt?.tick?.(this.simMs);
    if (digit === KEYS.STOP) {
      void this.fastStop();
      void this.deliver({ type: "dtmf", digit: KEYS.STOP });
      return;
    }
    void this.deliver({ type: "dtmf", digit: digit as Digit });
  }

  tick(simMs: number): void {
    this.simMs = simMs;
    this.stt?.tick?.(simMs);
  }

  async onHangup(): Promise<void> {
    this.clearTimers();
    if (!this.ended) {
      await this.deliver({ type: "hangup" });
    }
    this.stt?.close();
    this.carrier?.hangup();
  }

  private async onSttHypothesis(h: {
    text: string;
    confidence?: number;
    isFinal: boolean;
    alternatives?: string[];
    language?: string;
  }): Promise<void> {
    if (!this.meta || this.ended || this.suspended) return;
    this.resetSilenceTimer();

    if (!h.isFinal) {
      if (shouldStopOnInterim(h.text)) {
        if (!this.bargeInStopped) {
          this.bargeInStopped = true;
          void this.fastStop();
          void this.deliver({
            type: "speech",
            text: h.text,
            confidence: h.confidence,
            final: true,
          });
        }
      }
      return;
    }

    if (this.bargeInStopped) return;

    // Deterministic (no model): stop words in all 11 languages on the final transcript (interims are handled above).
    const safety = detectSafety(h.text);
    if (shouldStopOnInterim(h.text) || safety.kind === "stop") {
      this.bargeInStopped = true;
      void this.fastStop();
      await this.deliver({ type: "speech", text: h.text, confidence: h.confidence, final: true });
      return;
    }
    // Severe pain in any language ("bahut dard", "romba vali", "chest pain") → same path as key 9.
    // Mild, non-negated pain stays with the flow's pain scale / the brain's report_pain.
    if (safety.kind === "pain" && safety.severe) {
      this.bargeInStopped = true;
      void this.fastStop();
      void (this.deps.postEvent ?? postGatewayCallEvent)({
        callId: this.callId,
        carrier: "vobiz_stream",
        kind: "pain.reported",
        data: { level: "bahut", where: null, source: "phone_safety", lang: safety.lang },
      });
      await this.deliver({ type: "dtmf", digit: KEYS.STOP });
      return;
    }

    const durationMs = this.utteranceStartedAt > 0 ? Math.max(1, this.now() - this.utteranceStartedAt) : 0;
    const rmsDb = accumulateRmsDb(this.utteranceFrames);
    const wps = wordsPerSec(h.text, durationMs);
    const mood = moodFromUtterance(h.text, { wordsPerSec: wps, rmsDb });
    void (this.deps.postEvent ?? postGatewayCallEvent)({
      callId: this.callId,
      carrier: "vobiz_stream",
      kind: "mood.signal",
      data: { mood: mood.mood, energy: mood.energy, basis: mood.basis },
    });

    this.utteranceStartedAt = 0;
    this.utteranceFrames = [];

    await this.deliverSpeech(h.text, h.confidence, h.language, h.alternatives);
  }

  /**
   * Free speech: the deterministic flow still owns state (phase, reps, pain). In cascade mode the Gemini
   * brain voices its next step in Papa ji's language; safety/consent/stop/red-flag turns stay verbatim clips.
   */
  private async deliverSpeech(text: string, confidence?: number, language?: string, alternatives?: string[]): Promise<void> {
    const input: FlowInput = { type: "speech", text, confidence, final: true };
    const brain = this.brain;
    const redFlag = detect(text, alternatives ?? [], this.locale);
    if (this.brainMode === "clips" || !brain?.configured || redFlag) {
      await this.deliver(input);
      return;
    }
    if (this.ended) return;
    const send = this.deps.deliverInput ?? postGatewayFlowInput;
    let out: FlowOutput;
    try {
      out = await send(this.callId, input, "vobiz_stream", this.meta?.elderId);
    } catch (err) {
      console.error("[sahara-gateway] v3 flow input failed:", err instanceof Error ? err.message : String(err));
      return;
    }
    if (isDeterministicTurn(out) || this.localStopPlayed) {
      await this.applyOutput(out);
      return;
    }

    const gen = ++this.brainGen;
    const synth = this.deps.synth ?? synthesizeDynamicLine;
    let chain: Promise<void> = Promise.resolve();
    let played = 0;
    const live = () => gen === this.brainGen && !this.localStopPlayed && !this.ended && !this.suspended;
    const res = await brain.respond(
      {
        utterance: text,
        sttLanguage: language,
        callLocale: this.locale,
        previousLocale: this.replyLocale,
        script: out.say,
        history: this.history,
      },
      (sentence, loc) => {
        if (!live()) return;
        const pending = synth(ttsLocaleToPackLocale(loc), sentence, { format: "ulaw" });
        pending.catch(() => undefined);
        chain = chain.then(async () => {
          if (!live()) return;
          try {
            const audio = await pending;
            if (!live()) return;
            this.carrier?.play({ kind: "pcm", encoding: "mulaw8k", payload: audio.ulaw });
          } catch (err) {
            if (!live()) return;
            this.deps.onTtsFailure?.(err, sentence);
            if (this.suspended) return;
            this.carrier?.play({ kind: "clip", clipId: "dynamic", text: sentence });
          }
          played += 1;
        });
      },
    );
    await chain;
    this.replyLocale = res.locale;
    this.history.push("Papa ji: " + text.slice(0, 200));
    if (res.sentences.length) this.history.push("Sahara: " + res.sentences.join(" ").slice(0, 240));
    this.history = this.history.slice(-8);
    console.log(
      "[sahara-gateway] brain " + (res.ok ? "ok" : "fallback:" + (res.reason ?? "none")) +
        " locale=" + res.locale + " first=" + (res.firstSentenceMs ?? "-") + "ms sentences=" + res.sentences.length,
    );
    if (gen !== this.brainGen || this.localStopPlayed || this.suspended) return;
    // Never silent: if Gemini timed out / failed before any audio, play the flow's own clips.
    await this.applyOutput(res.ok && played > 0 ? { ...out, say: [] } : out);
    if (res.toolCalls.length) await this.handleBrainTools(res.toolCalls);
  }

  private async handleBrainTools(calls: LiveToolCall[]): Promise<void> {
    const post = this.deps.postEvent ?? postGatewayCallEvent;
    for (const c of calls) {
      if (c.name === "report_pain") {
        void post({ callId: this.callId, carrier: "vobiz_stream", kind: "pain.reported", data: { level: c.args.level, where: c.args.where, source: "phone_brain" } });
        if (c.args.level === "bahut") {
          // Same deterministic path as key 9.
          void this.fastStop();
          await this.deliver({ type: "dtmf", digit: KEYS.STOP });
        }
      } else if (c.name === "log_rep") {
        void post({ callId: this.callId, carrier: "vobiz_stream", kind: "rep.voice_confirm", data: { n: c.args.n ?? null } });
      } else if (c.name === "end_session") {
        void post({ callId: this.callId, carrier: "vobiz_stream", kind: "session.end_requested", data: { reason: c.args.reason ?? null } });
      }
    }
  }

  private async fastStop(): Promise<void> {
    if (this.localStopPlayed) return;
    this.localStopPlayed = true;
    this.brainGen += 1; // drop any Gemini sentences still synthesising
    this.metrics.lastStopKeyAtMs = this.now();
    this.carrier?.clearAudio();
    this.metrics.lastClearAudioAtMs = this.now();
    if (this.metrics.lastStopKeyAtMs !== null) {
      this.metrics.clearLatencyMs = this.metrics.lastClearAudioAtMs - this.metrics.lastStopKeyAtMs;
    }

    const planLang: CallLang = this.locale === "pa" ? "pa" : this.locale === "en-IN" ? "en" : "hi";
    const items: SayItem[] = [
      { promptId: "v3.stop", text: renderPrompt("v3.stop", planLang) },
      { promptId: "v3.in30", text: renderPrompt("v3.in30", planLang) },
    ];
    void this.playSay(items);
    this.scheduleCalm(CALM_CHECK_DELAY_MS);
  }

  private scheduleCalm(ms: number): void {
    if (this.suspended) return;
    if (this.calmTimer) clearTimeout(this.calmTimer);
    this.calmTimer = setTimeout(() => {
      void this.deliver({ type: "timer", name: "calm_check" });
    }, ms);
  }

  private resetSilenceTimer(): void {
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    if (this.expect === "none" || this.ended || this.suspended) return;
    this.silenceTimer = setTimeout(() => {
      void this.deliver({ type: "timeout" });
    }, SILENCE_TIMEOUT_MS);
  }

  private clearTimers(): void {
    if (this.calmTimer) clearTimeout(this.calmTimer);
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    this.calmTimer = null;
    this.silenceTimer = null;
  }

  private async deliver(input: FlowInput): Promise<void> {
    if (this.ended && input.type !== "hangup") return;
    const send = this.deps.deliverInput ?? postGatewayFlowInput;
    try {
      const out = await send(this.callId, input, "vobiz_stream", this.meta?.elderId);
      await this.applyOutput(out);
    } catch (err) {
      console.error("[sahara-gateway] v3 flow input failed:", err instanceof Error ? err.message : String(err));
      if (input.type === "dtmf" && input.digit === KEYS.STOP && !this.localStopPlayed) {
        await this.fastStop();
      }
    }
  }

  private async applyOutput(out: FlowOutput): Promise<void> {
    this.expect = out.expect;
    if (out.hangup || out.next.phase === "ended" || out.next.phase === "red_flag") {
      this.ended = true;
      this.clearTimers();
    }
    if (out.say.length > 0 && !(this.localStopPlayed && out.next.phase === "stopped")) {
      await this.playSay(out.say);
    }
    for (const t of out.timers) {
      if (t.name === "calm_check") this.scheduleCalm(t.ms);
    }
    this.resetSilenceTimer();
    if (out.hangup) {
      this.ended = true;
      this.clearTimers();
      this.stt?.close();
      this.carrier?.hangup();
    }
  }

  private async playSay(items: SayItem[]): Promise<void> {
    if (!this.carrier || this.suspended) return;
    // Latency: kick off TTS for every line at once so line 2 is ready while line 1 plays.
    const hasKey = Boolean(process.env.SARVAM_API_KEY);
    const pendings = items.map((item) => {
      const c = readClipBytes(this.locale, item.promptId, "ulaw");
      if (c?.length || !hasKey) return null;
      const p = synthesizeDynamicLine(this.locale, item.text, { format: "ulaw" });
      p.catch(() => undefined);
      return p;
    });
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (this.suspended) return;
      const clip = readClipBytes(this.locale, item.promptId, "ulaw");
      console.log("[sahara-gateway] say " + item.promptId + " locale=" + this.locale + " clipBytes=" + (clip?.length ?? 0));
      if (clip?.length) {
        this.carrier.play({ kind: "clip", clipId: item.promptId, text: item.text });
        continue;
      }
      try {
        if (!process.env.SARVAM_API_KEY) {
          this.carrier.play({ kind: "clip", clipId: "dynamic", text: item.text });
          continue;
        }
        const synth = await (pendings[i] ?? synthesizeDynamicLine(this.locale, item.text, { format: "ulaw" }));
        console.log("[sahara-gateway] dynamic TTS ok bytes=" + synth.ulaw.length);
        this.carrier.play({ kind: "pcm", encoding: "mulaw8k", payload: synth.ulaw });
      } catch (err) {
        console.error("[sahara-gateway] dynamic TTS failed:", err instanceof Error ? err.message : String(err));
        this.deps.onTtsFailure?.(err, item.text);
        if (this.suspended) return;
        this.carrier.play({ kind: "clip", clipId: "dynamic", text: item.text });
      }
    }
  }
}

export function assertV3StopClearWithin(metrics: V3RunnerMetrics, maxMs = STOP_CLEAR_DEADLINE_MS): void {
  if (metrics.clearLatencyMs === null) throw new Error("No STOP clear latency recorded");
  if (metrics.clearLatencyMs > maxMs) {
    throw new Error(`clearAudio latency ${metrics.clearLatencyMs}ms exceeds ${maxMs}ms`);
  }
}