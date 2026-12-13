// src/v3/contracts/index.ts — OWNER: Agent A. Additive changes only, at merge windows.
export * from "@/v3/contracts/p3";
export type CallLang = "hi" | "pa" | "en";
export type UiLang = "en" | "hi";
export type PhoneType = "keypad" | "smartphone";
export type Weekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
export type Carrier = "exotel_ivr" | "vobiz_stream" | "exotel_stream" | "browser" | "fake";
export type Digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "*" | "#";
export interface Tri { en: string; hi: string; pa?: string }

export const KEYS = { YES: "1", NO: "2", REPEAT: "3", STOP: "9", FAMILY: "0" } as const;
export const CALM_CHECK_DELAY_MS = 30_000;
export const STOP_ACK_DEADLINE_MS = 300;
export const RETRY_AFTER_MS = 15 * 60_000;
export const MISSED_CALL_CALLBACK_MS = 20_000;

/* ---------- setup (exact localStorage keys from /app/setup-*.html) ---------- */
export interface SetupPayload {
  rel?: string; yname: string; ywa: string;                 // step 1
  callname: string; city?: string; pphone: string; ptype: PhoneType; // step 2
  lang: CallLang; time: string; days: Weekday[];            // step 3, time like "7:30 AM"
  q_heart?: "yes" | "no"; q_fall?: "yes" | "no"; q_joint?: "yes" | "no"; q_avoid?: string; // step 4
  program?: "none" | "physio"; clinicianCode?: string;      // coming
}
export interface ElderExt {
  elderId: string; phoneType: PhoneType; callLang: CallLang; callDays: Weekday[]; city?: string;
  callTime?: string;
  screening: { heart: boolean; fall: boolean; joint: boolean; avoid?: string };
  observes: FastKey[]; programId?: string; medicines: Medicine[];
}
export type FastKey = "ekadashi" | "navratri" | "ramzan" | "karva_chauth" | "other";
export interface Medicine { id: string; name: string; spoken: Tri; time: string /* HH:MM */; days?: Weekday[] }

/* ---------- programs ---------- */
export type ProgramKind =
  | "general" | "physio_home" | "post_fracture" | "post_surgery_knee" | "post_surgery_hip" | "post_surgery_spine"
  | "stroke" | "fall_prevention" | "arthritis" | "back_pain" | "cardiac" | "pulmonary" | "diabetes_bp";
export type ExerciseTag = "seated" | "standing" | "load_bearing" | "balance" | "breathing" | "walking" | "hand" | "speech" | "overhead" | "lying";
export interface ExerciseDef { id: string; name: Tri; cue: Tri; tags: ExerciseTag[]; defaultReps: number; holdSec?: number; kinds: ProgramKind[]; reviewNote: string }
export interface Clinician { id: string; name: string; nameHi?: string; role: "physio" | "doctor"; whatsapp?: string; clinic?: string; code: string }
export interface ProgramExercise { exerciseId: string; reps: number; sets: number; holdSec?: number; side?: "left" | "right" | "both"; minReps?: number; note?: string }
export interface PainRules { slowAt: number; cancelAt: number; slowFactor: number; skipTagsWhenSlow: ExerciseTag[]; trendAvgAlert: number; trendDays: number }
export const DEFAULT_PAIN_RULES: PainRules = { slowAt: 4, cancelAt: 5, slowFactor: 0.7, skipTagsWhenSlow: ["load_bearing"], trendAvgAlert: 4, trendDays: 3 };
export interface Program {
  id: string; elderId: string; clinicianId: string; kind: ProgramKind; title: Tri; week: number; totalWeeks: number;
  exercises: ProgramExercise[]; painRules: PainRules; startDate: string; reviewDate?: string;
  status: "active" | "paused" | "done"; updatedAt: string;
}
export interface PainScore { id: string; elderId: string; programId?: string; callId: string; score: 1 | 2 | 3 | 4 | 5; at: string }

/* ---------- context ---------- */
export interface ContextSnapshot {
  elderId: string; date: string; city?: string; aqi?: number; tempMaxC?: number; badAir: boolean; heat: boolean;
  day?: { key: string; kind: "festival" | "fast"; name: Tri; source: string };
  source: "open-meteo" | "fixture" | "none"; fetchedAt: string;
}

/* ---------- plan ---------- */
export type AdjustmentCode =
  | "pain_slow" | "pain_cancel" | "pain_trend_alert" | "bad_air_indoor" | "heat_gentle" | "fasting_gentle" | "festival_wish"
  | "tired_rest" | "adaptive_up" | "adaptive_pause" | "screening_gentle" | "limits_skip";
export interface PlanAdjustment { code: AdjustmentCode; detail: Tri; exerciseIds?: string[] }
export interface PlannedExercise { exerciseId: string; reps: number; sets: number; holdSec?: number; paceFactor: number; skipped?: AdjustmentCode }
export type CallStepKind =
  | "greeting" | "consent" | "family_voice_note" | "context_line" | "feel_check" | "pain_score" | "exercise"
  | "medicine_check" | "memory_check" | "closing";
export interface CallPlan {
  id: string; elderId: string; date: string; lang: CallLang; source: "general" | "program"; programId?: string;
  steps: CallStepKind[]; exercises: PlannedExercise[]; adjustments: PlanAdjustment[];
  voiceNoteId?: string; medicineIds: string[]; memoryCheck: boolean; createdAt: string;
}

/* ---------- call flow (B implements; C/F drive) ---------- */
export type CallPhase = "ringing" | "in_session" | "stopped" | "calm_check" | "red_flag" | "rest" | "ended" | "no_answer";
export type StopReason = "keypad_9" | "voice_stop" | "red_flag" | "pain_cancel" | "hangup" | "no_answer" | "tired_rest";
export type FlowInput =
  | { type: "answered" } | { type: "dtmf"; digit: Digit } | { type: "speech"; text: string; confidence?: number; final: boolean }
  | { type: "timeout" } | { type: "timer"; name: "calm_check" } | { type: "hangup" };
export type ExpectKind = "none" | "yes_no" | "feel_1_3" | "pain_1_5" | "digits_3" | "any";
export interface SayItem { promptId: PromptId; text: string; clipUrl?: string; params?: Record<string, string | number> }
export interface FlowState {
  callId: string; plan: CallPlan; phase: CallPhase; stepIndex: number; exerciseIndex: number; rep: number;
  expect: ExpectKind; painScore?: PainScore["score"]; calmTries: number; stopReason?: StopReason; memoryDigits?: string;
  subStep?: number; silenceTries?: number; feelDigit?: 1 | 2 | 3; medIndex?: number;
  orientationDone?: boolean; digitBuffer?: string; exerciseCue?: boolean;
}
export interface FlowOutput {
  next: FlowState; say: SayItem[]; expect: ExpectKind;
  events: CallEventDraft[]; timers: { name: "calm_check" | "silence"; ms: number }[]; hangup: boolean;
}
export type PromptId = string; // canonical list lives in src/v3/domain/prompts.ts (B); clip files public/clips/{lang}/{promptId}.mp3

/* ---------- events (single log; SSE; subscribers) ---------- */
export type CallEventKind =
  | "call.ringing" | "call.answered" | "call.no_answer" | "call.ended"
  | "step.started" | "step.completed" | "input.dtmf" | "input.speech"
  | "stop.keypad" | "stop.voice" | "redflag.detected" | "calm.started" | "calm.result"
  | "pain.scored" | "plan.adjusted" | "medicine.ack" | "memory.result" | "mood.signal" | "voicenote.played"
  | "whatsapp.queued" | "whatsapp.sent" | "whatsapp.failed" | "alert.raised"
  | "missedcall.received" | "callback.scheduled" | "voicenote.received"
  | "state.changed" | "summary.ready";
export interface CallEventDraft { kind: CallEventKind; data?: Record<string, unknown> }
export interface CallEvent extends CallEventDraft {
  id: string;
  callId: string;
  elderId: string;
  carrier: Carrier;
  at: string;
  /** Monotonic SSE id (P3); optional on legacy rows. */
  sseId?: number;
}
export interface CallRecordV3 {
  id: string; elderId: string; carrier: Carrier; providerCallSid?: string; planId: string; phase: CallPhase;
  startedAt: string; endedAt?: string; stopReason?: StopReason; calmResult?: "fine" | "not_fine" | "no_response";
  painScore?: PainScore["score"]; legacySessionId?: string; reason: "scheduled" | "retry" | "callback" | "manual";
  /** Set once the family WhatsApp for this call end went out (idempotency). */
  familyNotifiedAt?: string; disconnectReason?: string; durationSec?: number; endStatus?: "completed" | "disconnected_early" | "stopped";
  transcriptSnippet?: string;
}

/* ---------- adapters (C) ---------- */
export interface TelephonyAdapter {
  carrier: Carrier; capabilities: { liveVoice: boolean; dtmf: boolean; inboundMissedCall: boolean };
  placeCall(i: { elderId: string; to: string; callId: string; planId: string }): Promise<{ placed: boolean; providerCallSid?: string; error?: string }>;
}

/* ---------- family / AI (D) ---------- */
export type WaKind =
  | "answered" | "summary" | "stop" | "calm_ok" | "calm_not_ok" | "red_flag" | "rest" | "partial" | "missed" | "missed_final"
  | "pain_slow" | "pain_cancel" | "medicine_missed" | "weekly_summary" | "physio_report" | "early_warning" | "disconnected";
export interface VoiceNote { id: string; elderId: string; from: string; durationSec: number; path: string; mime: string; playable: Carrier[]; playedAt?: string; createdAt: string }
export interface MoodSignal { id: string; elderId: string; callId: string; mood: "bright" | "calm" | "low"; energy: "high" | "ok" | "low"; basis: ("keypad" | "voice_rate" | "voice_energy")[]; at: string }
export interface MemoryCheck { id: string; elderId: string; callId: string; score: 0 | 1 | 2 | 3 | 4; at: string }
export interface MedicineAck { id: string; elderId: string; callId: string; medicineId: string; taken: boolean | null; at: string }
export interface WeeklySummary { id: string; elderId: string; weekStart: string; text: Tri; mode: "gemini" | "template"; audioPath?: string; sentAt?: string }
export interface PhysioReport { id: string; programId: string; week: number; sessions: number; repsDone: number; holdsDone: number; painTrend: number[]; skipped: { exerciseId: string; reason: AdjustmentCode }[]; notes: string[]; createdAt: string; sentAt?: string }
export interface AskAnswer { answer: string; lang: UiLang; sources: { kind: "call" | "plan" | "program"; id: string; date: string }[]; mode: "rules" | "gemini"; refused?: "medical" | "out_of_scope" }

/* ---------- dashboard ---------- */
export interface DashboardState {
  elder: { id: string; callname: string; lang: CallLang; phoneType: PhoneType; nextCallAt: string; city?: string };
  family: { name: string; relation?: string; whatsapp: string };
  today?: CallPlan; streakDays: number; last14: { date: string; status: string; minutes: number; painScore?: number }[];
  mood?: MoodSignal;
  earlyWarning?: { code: string; detail: Tri };
  program?: {
    id: string;
    title: Tri;
    week: number;
    totalWeeks: number;
    clinician: string;
    lastPain?: number;
    pacing?: import("@/v3/contracts/p3").P3ProgramPacing;
    nextSession?: import("@/v3/contracts/p3").P3NextSession;
  };
  messages: {
    id: string;
    kind: WaKind | "summary" | "alert";
    body: string;
    stage: string;
    at: string;
    waKind?: WaKind;
    waMeUrl?: string;
  }[];
  alerts: { id: string; severity: "urgent" | "info"; reason: string; at: string; acked: boolean }[];
  live?: { callId: string; phase: CallPhase };
  modes: { telephony: Carrier; whatsapp: "meta" | "wa_me" | "simulated"; llm: "gemini" | "template"; stub: boolean };
}