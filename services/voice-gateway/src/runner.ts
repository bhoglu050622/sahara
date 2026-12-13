import {
  createEngine,
  step,
  type EngineConfig,
  type EngineState,
  type SpokenLine,
} from "@/lib/conversation/engine";
import { isLocale, languageToLocale, type Locale } from "@/lib/content";
import { dateKey } from "@/lib/dates";
import type { SessionInput, SessionStatus, TranscriptLine } from "@/lib/types";
import type { CarrierPort, CallStartMeta } from "./carriers/types";
import type { SttAdapter } from "./stt/types";
import { shouldStopOnInterim } from "./stop-spotter";
import { appendTurn } from "./persist";
import {
  fetchCallContext,
  postGatewayAlert,
  postGatewaySession,
  type GatewayElderContext,
} from "./web-client";
import type { GatewayMirrorEvent } from "@/lib/voice/gateway-mirror";
import { sessionSourceForCarrier } from "./session-source.js";

const STOP_CLEAR_DEADLINE_MS = 300;

export type RunnerDeps = {
  loadContext?: (elderId: string) => Promise<GatewayElderContext>;
  postAlert?: typeof postGatewayAlert;
  postSession?: typeof postGatewaySession;
  now?: () => number;
  onMirror?: (evt: GatewayMirrorEvent) => void;
};

export type RunnerMetrics = {
  lastClearAudioAtMs: number | null;
  lastInterimStopAtMs: number | null;
  clearLatencyMs: number | null;
};

type TranscriptAccum = TranscriptLine[];

export class CallRunner {
  /** End-of-speech → final-transcript lag for the elder turn being handled (Sarvam VAD + STT). */
  private pendingSttLagMs: number | undefined;
  /** Set once a stop word on a partial transcript has ended the session. */
  private bargeInStopped = false;
  private state: EngineState | null = null;
  private startedAt = "";
  private simMs = 0;
  private carrier: CarrierPort | null = null;
  private stt: SttAdapter | null = null;
  private meta: CallStartMeta | null = null;
  private context: GatewayElderContext | null = null;
  private transcript: TranscriptAccum = [];
  private speakingUntilMs = 0;
  private alertPosted = false;
  private sessionPosted = false;
  private lastElderWallMs: number | null = null;
  private turnGapMs: number[] = [];
  readonly metrics: RunnerMetrics = {
    lastClearAudioAtMs: null,
    lastInterimStopAtMs: null,
    clearLatencyMs: null,
  };

  constructor(
    private readonly deps: RunnerDeps = {},
  ) {}

  private now(): number {
    return this.deps.now?.() ?? Date.now();
  }

  async begin(meta: CallStartMeta, carrier: CarrierPort, stt: SttAdapter): Promise<void> {
    this.meta = meta;
    this.carrier = carrier;
    this.stt = stt;
    const load = this.deps.loadContext ?? fetchCallContext;
    this.context = await load(meta.elderId);
    // The browser simulator lets the elder pick the call language; the gateway must speak it,
    // not the elder's stored default (STT is already opened in that locale).
    if (meta.persona && isLocale(meta.persona)) {
      this.context = { ...this.context, callLocale: meta.persona };
    }
    const cfg = this.engineConfig(this.context);
    this.state = createEngine(cfg);
    this.startedAt = new Date().toISOString();

    stt.reset();
    stt.onHypothesis((h) => void this.onSttHypothesis(h));

    const res = step(this.state, { type: "start" });
    this.state = res.state;
    this.playLines(res.lines);
  }

  private engineConfig(ctx: GatewayElderContext): EngineConfig {
    const locale: Locale = isLocale(ctx.callLocale ?? "")
      ? (ctx.callLocale as Locale)
      : languageToLocale(ctx.language);
    return {
      salutation: ctx.salutation,
      condition: ctx.condition,
      language: ctx.language,
      locale,
      callTime: ctx.callTime,
      quick: true,
      limits: ctx.limits,
      ledgerConsentGranted: ctx.ledgerConsentGranted,
      familyName: ctx.familyName,
      sessionDate: ctx.sessionDate,
    };
  }

  onMedia(frame: Uint8Array): void {
    this.stt?.pushAudio(frame);
  }

  onDtmf(digit: string): void {
    if (!this.state) return;
    this.simMs += 20;
    this.tickStt();
    void this.applyEngine({ type: "keypad", key: digit }, digit, "keypad");
  }

  /** Advance deterministic stub STT (sim clock). */
  tick(simMs: number): void {
    this.simMs = simMs;
    this.stt?.tick?.(simMs);
    if (this.speakingUntilMs > 0 && simMs >= this.speakingUntilMs) {
      this.speakingUntilMs = 0;
    }
  }

  private tickStt(): void {
    this.stt?.tick?.(this.simMs);
  }

  private async onSttHypothesis(h: {
    text: string;
    confidence?: number;
    isFinal: boolean;
    alternatives?: string[];
    endOfSpeechLagMs?: number;
  }): Promise<void> {
    if (!this.state || !this.meta) return;
    if (h.isFinal) this.pendingSttLagMs = h.endOfSpeechLagMs;
    if (h.alternatives?.length) {
      this.deps.onMirror?.({
        type: "n-best",
        hypotheses: [h.text, ...h.alternatives].filter(Boolean),
        confidence: h.confidence,
      });
    }
    if (!h.isFinal) {
      if (shouldStopOnInterim(h.text)) {
        this.metrics.lastInterimStopAtMs = this.simMs;
        this.carrier?.clearAudio();
        this.metrics.lastClearAudioAtMs = this.simMs;
        if (this.metrics.lastInterimStopAtMs !== null) {
          this.metrics.clearLatencyMs =
            this.metrics.lastClearAudioAtMs - this.metrics.lastInterimStopAtMs;
        }
        this.speakingUntilMs = 0;
        if (!this.bargeInStopped) {
          // A stop word heard mid-sentence ends the session exactly like keypad 9:
          // cut audio now, then let the engine say its gentle stop line once.
          this.bargeInStopped = true;
          this.deps.onMirror?.({ type: "halt" });
          await this.applyEngine({ type: "keypad", key: "9" }, h.text, "voice");
        }
      }
      return;
    }
    if (this.bargeInStopped) {
      // The final transcript of the same "ruko" — the session is already stopped.
      return;
    }
    this.speakingUntilMs = 0;
    await this.applyEngine(
      { type: "utterance", text: h.text, confidence: h.confidence ?? 0.9 },
      h.text,
      "voice",
    );
  }

  private async applyEngine(
    event: Parameters<typeof step>[1],
    elderText: string,
    via: "voice" | "keypad",
  ): Promise<void> {
    if (!this.state || !this.meta) return;
    const at = this.simMs;
    this.lastElderWallMs = this.now();
    this.transcript.push({ speaker: "elder", text: elderText, at, via });
    void appendTurn(this.meta.callId, { atMs: at, speaker: "elder", text: elderText, via });

    const res = step(this.state, event);
    this.state = res.state;
    const sttLagMs = via === "voice" ? this.pendingSttLagMs : undefined;
    this.pendingSttLagMs = undefined;
    this.deps.onMirror?.({ type: "transcript", speaker: "elder", text: elderText, at, sttLagMs });
    this.playLines(res.lines);
    for (const line of res.lines) {
      this.transcript.push({ speaker: "sahara", text: line.text, alt: line.alt, at: at });
      void appendTurn(this.meta.callId, { atMs: at, speaker: "sahara", text: line.text });
      this.deps.onMirror?.({
        type: "transcript",
        speaker: "sahara",
        text: line.text,
        alt: line.alt,
        at,
      });
    }

    if (this.state.redFlag) {
      const tier = this.state.redFlag.tier ?? 1;
      this.deps.onMirror?.({
        type: "safety",
        decision: `tier${tier}`,
        category: this.state.redFlag.category,
      });
      if (tier === 1) {
        this.carrier?.clearAudio();
        this.speakingUntilMs = 0;
        this.deps.onMirror?.({ type: "halt" });
      }
    }

    await this.maybePostAlert();
    if (this.state.ended) await this.finishCall(false);
  }

  private playLines(lines: SpokenLine[]): void {
    if (!this.carrier) return;
    if (this.lastElderWallMs !== null && lines.length > 0) {
      const turnMs = this.now() - this.lastElderWallMs;
      this.turnGapMs.push(turnMs);
      this.lastElderWallMs = null;
    }
    let delay = 0;
    for (const line of lines) {
      const spoken = line.speak || line.text;
      const clipPrompt =
        line.promptId && line.kind !== "count" && !line.exercise ? line.promptId : undefined;
      this.carrier.play({ kind: "clip", clipId: clipPrompt ?? "dynamic", text: spoken });
      this.deps.onMirror?.({
        type: "play",
        promptId: clipPrompt,
        text: spoken,
        alt: line.alt,
      });
      delay += line.pauseAfterMs + Math.min(2400, spoken.length * 45);
    }
    if (delay > 0) this.speakingUntilMs = this.simMs + delay;
  }

  private async maybePostAlert(): Promise<void> {
    if (!this.state || !this.meta || !this.context || this.alertPosted) return;
    const rf = this.state.redFlag;
    if (!rf) return;
    const tier = rf.tier ?? 1;
    if (tier !== 1) return;
    const post = this.deps.postAlert ?? postGatewayAlert;
    await post({
      elderId: this.context.elderId,
      sessionId: this.meta.callId,
      severity: "urgent",
      reason: `Red flag: ${rf.category}`,
      quote: rf.quote,
      category: rf.category,
    });
    this.alertPosted = true;
  }

  async onHangup(abrupt = false): Promise<void> {
    if (!this.state) return;
    if (!this.state.ended) {
      const midExercise = this.speakingUntilMs > this.simMs;
      const res = step(this.state, { type: "hangup", midExercise });
      this.state = res.state;
    }
    await this.finishCall(abrupt);
  }

  private async finishCall(abrupt: boolean): Promise<void> {
    if (!this.state || !this.meta || !this.context || this.sessionPosted) return;
    this.sessionPosted = true;
    const session = this.toSessionInput(this.state, abrupt);
    const post = this.deps.postSession ?? postGatewaySession;
    try {
      const carrier = this.meta.carrier ?? "fake";
      await post({
        callId: this.meta.callId,
        elderId: this.context.elderId,
        carrier,
        session: { ...session, source: sessionSourceForCarrier(carrier) },
      });
    } catch (err) {
      console.error("[sahara-gateway] session save failed:", err instanceof Error ? err.message : String(err));
    } finally {
      // Always release the call: a failed save must not leave the STT socket or carrier open.
      this.deps.onMirror?.({ type: "ended", status: session.status ?? "stopped" });
      void this.persistCallMetrics();
      this.carrier?.hangup();
      this.stt?.close();
    }
  }

  private toSessionInput(state: EngineState, abrupt: boolean): SessionInput & { status: SessionStatus } {
    let status: SessionStatus = state.status ?? "stopped";
    if (abrupt && state.started && status !== "completed" && status !== "no_response") {
      status = "incomplete";
    }
    const exercises = state.completedIds;
    return {
      status,
      date: dateKey(new Date(this.startedAt)),
      routine: state.routine,
      painBefore: state.painBefore,
      painAfter: state.painAfter,
      exercisesDone: state.exercisesDone,
      exercisesTotal: state.exercises.length,
      exercises,
      redFlag: state.redFlag,
      concerns: state.concerns,
      tomorrowConfirmed: state.tomorrowConfirmed,
      keypadUsed: state.keypadUsed,
      startedAt: this.startedAt,
      endedAt: new Date().toISOString(),
      transcript: this.transcript,
    };
  }

  getState(): EngineState | null {
    return this.state;
  }

  getTurnGapMs(): number[] {
    return this.turnGapMs;
  }

  private async persistCallMetrics(): Promise<void> {
    if (!this.meta) return;
    try {
      const { recordAttemptMetrics } = await import("@/lib/server/call-attempts");
      await recordAttemptMetrics(this.meta.callId, {
        turnGapMs: this.turnGapMs,
        stopLatencyMs: this.metrics.clearLatencyMs,
      });
      const gaps = this.turnGapMs;
      if (gaps.length > 0) {
        const sorted = [...gaps].sort((a, b) => a - b);
        const p50 = sorted[Math.floor((sorted.length - 1) * 0.5)] ?? 0;
        const p95 = sorted[Math.floor((sorted.length - 1) * 0.95)] ?? p50;
        console.info(
          `[sahara-gateway] call ${this.meta.callId} metrics turn_gap_p50_ms=${p50} turn_gap_p95_ms=${p95} stop_latency_ms=${this.metrics.clearLatencyMs ?? "n/a"}`,
        );
      }
    } catch {
      /* metrics are best-effort when web store is unavailable */
    }
  }
}

export function assertStopClearWithin(metrics: RunnerMetrics, maxMs = STOP_CLEAR_DEADLINE_MS): void {
  if (metrics.clearLatencyMs === null) throw new Error("No STOP clear latency recorded");
  if (metrics.clearLatencyMs > maxMs) {
    throw new Error(`clearAudio latency ${metrics.clearLatencyMs}ms exceeds ${maxMs}ms`);
  }
}