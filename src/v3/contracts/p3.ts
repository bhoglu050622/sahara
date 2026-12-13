/** P3 shared API contract (marketing + app + calls). */
export type P3AppMode = "demo" | "live";

export type P3FeatureId =
  | "sarvam-voice"
  | "wispr-dictation"
  | "ask-sahara"
  | "safety-guardrail"
  | "adaptive-pacing"
  | "rehab-personalizer"
  | "weekly-summary-audio"
  | "whatsapp"
  | "telephony";

export type P3FeatureStatus = "live" | "demo" | "needs_key" | "off";
export type P3FeatureKind = "ai" | "system";

export interface P3FeatureRow {
  id: P3FeatureId;
  label: string;
  kind: P3FeatureKind;
  status: P3FeatureStatus;
  provider?: string;
  model?: string;
  honestNote: string;
  languages?: ("hi" | "pa" | "en")[];
}

export interface P3FeaturesResponse {
  ok: true;
  mode: P3AppMode;
  generatedAt: string;
  features: P3FeatureRow[];
}

export type P3SseEventName =
  | "call.started"
  | "call.step"
  | "call.dtmf"
  | "call.stop9"
  | "call.pain"
  | "call.guardrail"
  | "call.ended"
  | "whatsapp.queued"
  | "whatsapp.sent"
  | "summary.ready"
  | "state.changed";

export interface P3SseEnvelope {
  callId?: string;
  at: string;
  [key: string]: unknown;
}

export type P3GuardrailDecision = "allow" | "soften" | "stop" | "escalate";

export interface P3CallTraceStep {
  t: string;
  kind: string;
  promptId?: string;
  clip?: string;
  text: string;
  dtmf?: string;
  ms?: number;
}

export interface P3CallTraceGuardrail {
  t: string;
  rule: string;
  input: string;
  decision: P3GuardrailDecision;
  reason: string;
}

export interface P3AiMeta {
  mode: "gemini" | "rules" | "wispr" | "stub";
  model?: string;
  latencyMs: number;
  refused?: boolean;
}

export interface P3CallTraceResponse {
  callId: string;
  elder: { id: string; callname: string };
  startedAt: string;
  steps: P3CallTraceStep[];
  guardrail: P3CallTraceGuardrail[];
  stop9Ms?: number;
  ai?: P3AiMeta;
}

export interface P3PainDay {
  date: string;
  painScore?: number;
  minutes: number;
  status: string;
  weekday: string;
}

export interface P3WeekStats {
  morningsDone: number;
  morningsTotal: number;
  totalMinutes: number;
  bestDay?: { weekday: string; minutes: number };
  restDays: number;
  adherenceLabel: string;
}

export interface P3ProgramPacing {
  paceFactor: number;
  repScale: number;
  reason: string;
}

export interface P3NextSession {
  moves: { exerciseId: string; reps: number; sets: number }[];
  reps: number;
  rationale: string;
  clinicianReview: boolean;
}

export interface P3StateExtras {
  series14: P3PainDay[];
  week: P3WeekStats;
  pacing?: P3ProgramPacing;
  nextSession?: P3NextSession;
}

export interface P3CallTraceRecord {
  callId: string;
  elderId: string;
  startedAt: string;
  steps: P3CallTraceStep[];
  guardrail: P3CallTraceGuardrail[];
  stop9Ms?: number;
  stop9At?: number;
}