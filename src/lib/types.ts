import type { Locale } from "@/lib/content/locales";
import type {
  CallEvent,
  CallPlan,
  CallRecordV3,
  Clinician,
  ContextSnapshot,
  ElderExt,
  FlowState,
  MedicineAck,
  MemoryCheck,
  MoodSignal,
  PainScore,
  PhysioReport,
  Program,
  VoiceNote,
  WeeklySummary,
} from "@/v3/contracts";

export type TelephonyScheduleKind = "calm.timeout" | "call.retry" | "missedcall.callback";

export interface TelephonySchedule {
  id: string;
  kind: TelephonyScheduleKind;
  callId: string;
  elderId: string;
  runAt: string;
  payload?: Record<string, unknown>;
}

export interface V3TelephonySlice {
  flowByCallId: Record<string, FlowState>;
  callSidToCallId: Record<string, string>;
  pendingGather: Record<string, { promptId: string; lang: string }>;
  schedules: TelephonySchedule[];
  missedCallsToday: Record<string, { date: string; count: number }>;
}

export type Language = "hindi" | "hinglish" | "english" | "bengali_hindi" | "punjabi_hindi";

/** Call / content-pack locale (14 modes). */
export type { Locale } from "@/lib/content/locales";
export type Condition =
  | "knee_pain"
  | "hip_fracture"
  | "back_pain"
  | "hand_fracture"
  | "general_strength"
  | "general_mobility";
export type UserRole = "elder" | "family" | "clinician";

export type UiLocale = Locale;
export type PainLevel = "low" | "medium" | "high";
export type SessionStatus = "completed" | "skipped" | "rescheduled" | "stopped" | "no_response" | "incomplete";
export type Routine = "standard" | "gentle";
export type InputVia = "voice" | "typed" | "tap" | "keypad";

export type ConsentPurpose = "exercise_guidance" | "family_summaries" | "safety_alerts";

/** Elder-first consent ledger row (WP-07). */
export interface ConsentRecord {
  id: string;
  elderId: string;
  purposes: ConsentPurpose[];
  /** When false, routine family summaries are off; safety alerts still go. */
  routineSummaries: boolean;
  locale: string;
  scriptVersion: string;
  at: string;
  method: "voice" | "keypad";
  evidence: string[];
  /** Elder said no on the consent call — blocks scheduled calls until a later yes. */
  declined?: boolean;
  revokedAt?: string;
}

/** Clinician / family exercise caps (WP-06). */
export interface ElderLimits {
  seatedOnly: boolean;
  noOverhead: boolean;
  recentSurgery: boolean;
  kneeReplacement: boolean;
  maxReps: number;
}

export interface Elder {
  id: string;
  name: string;
  salutation: string;
  phone: string;
  age?: number;
  language: Language;
  /** Preferred call language/locale (hi, pa, en-IN, …) when pack wiring lands. */
  callLocale?: string;
  callTime: string;
  condition: Condition;
  doctorLimits?: string;
  limits?: ElderLimits;
  whatsappOptIn?: boolean;
  /** Demo/sandbox profile — no real WhatsApp or PSTN. */
  isDemo?: boolean;
  city: string;
  familyName: string;
  familyRelation: string;
  familyWhatsapp: string;
  /** Secondary family / neighbour for escalation T+2. */
  familySecondaryName?: string;
  familySecondaryWhatsapp?: string;
  /** Optional clinician WhatsApp for escalation T+10. */
  clinicianWhatsapp?: string;
  /** Active analyzed care plan from uploaded medical/physiotherapy report. */
  carePlan?: import("@/v4/reports/types").CarePlanRecord;
  /** Persisted WhatsApp daily + weekly summary cadence. */
  whatsappSchedule?: import("@/v4/reports/types").CarePlanWhatsAppSchedule;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  /** Elder profile when role is elder. */
  elderId?: string;
  onboardingComplete: boolean;
  /** UI language preference */
  uiLocale?: UiLocale;
  /** WhatsApp / alert copy language for this family member (defaults to uiLocale). */
  msgLocale?: UiLocale;
  /** @deprecated use uiLocale */
  englishUi?: boolean;
  createdAt: string;
}

export interface FamilyLink {
  id: string;
  familyUserId: string;
  elderId: string;
  createdAt: string;
}

export interface ElderInvite {
  code: string;
  elderId: string;
  elderUserId: string;
  createdAt: string;
}

export type ElderInput = Omit<Elder, "id" | "updatedAt">;

export interface TranscriptLine {
  speaker: "sahara" | "elder" | "system";
  text: string;
  /** Devanagari rendering of a Sahara line, when available. */
  alt?: string;
  /** Milliseconds since the call connected. */
  at: number;
  via?: InputVia;
  confidence?: number;
  intentBadge?: string;
  ivrBadge?: string;
  /** STT n-best hypotheses for judge rail (desktop). */
  nBest?: string[];
  /** Wall-clock ms from listen start to this elder line. */
  turnLatencyMs?: number;
}

export type RedFlagCategory = "chest" | "breath" | "dizzy" | "fall" | "sharp_pain" | "bleeding" | "keypad_pain";

export interface RedFlag {
  category: RedFlagCategory;
  term: string;
  quote: string;
  tier?: 1 | 2;
  needsConfirm?: boolean;
}

export interface SessionRecord {
  id: string;
  elderId: string;
  date: string;
  startedAt: string;
  endedAt: string;
  status: SessionStatus;
  routine: Routine;
  painBefore: PainLevel | null;
  painAfter: PainLevel | null;
  exercisesDone: number;
  exercisesTotal: number;
  exercises: string[];
  redFlag: RedFlag | null;
  concerns: string[];
  tomorrowConfirmed: boolean | null;
  keypadUsed: boolean;
  transcript: TranscriptLine[];
  source: "browser" | "seed" | "phone";
}

export type SessionInput = Omit<SessionRecord, "id" | "elderId" | "source"> & {
  source?: SessionRecord["source"];
};

export type WhatsAppDeliveryStage = "sending" | "sent" | "delivered" | "read";

export interface WhatsAppMessage {
  id: string;
  elderId: string;
  sessionId: string | null;
  to: string;
  toName: string;
  body: string;
  kind: "summary" | "alert";
  provider: string;
  status: "simulated" | "sent" | "failed";
  error?: string;
  createdAt: string;
  direction?: "outbound" | "inbound";
  deliveryStage?: WhatsAppDeliveryStage;
  /** Meta `wamid` — used for delivery webhooks and quick-reply context. */
  providerMessageId?: string;
  waKind?: import("@/v3/contracts").WaKind;
  needsWaLink?: boolean;
  messageLang?: import("@/v3/contracts").UiLang;
  waMeUrl?: string;
}

export type EscalationState = "open" | "notified" | "acked" | "exhausted";

export type LadderStep =
  | "primary_whatsapp"
  | "primary_voice"
  | "secondary_whatsapp"
  | "secondary_voice"
  | "elder_check"
  | "welfare_hint"
  | "clinician_whatsapp";

export interface LadderEntry {
  step: LadderStep;
  scheduledAt: string;
  executedAt?: string;
  channel: string;
  detail: string;
}

export interface Alert {
  id: string;
  elderId: string;
  sessionId: string | null;
  severity: "urgent" | "info";
  reason: string;
  /** Machine-readable alert kind for per-viewer rendering (WP-11). */
  code?: string;
  params?: Record<string, string>;
  quote: string;
  createdAt: string;
  acknowledged: boolean;
  escalationState?: EscalationState;
  dedupeKey?: string;
  ladder?: LadderEntry[];
  ackedAt?: string;
}

export interface ProviderStatus {
  kind: "telephony" | "whatsapp" | "llm";
  label: string;
  provider: string;
  demo: boolean;
  envVars: string[];
}

export type ProviderEventKind = "telephony" | "whatsapp" | "llm";

export type WirePayloadFormat = "json" | "form" | "xml";

export interface WireRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  contentType: string;
  body: string | Record<string, unknown>;
  format: WirePayloadFormat;
}

export interface WireVariant {
  provider: string;
  label: string;
  request: WireRequest;
}

export interface ProviderEvent {
  id: string;
  kind: ProviderEventKind;
  label: string;
  provider: string;
  mode: "mock" | "live";
  sessionId: string | null;
  createdAt: string;
  durationMs?: number;
  demoNotice?: string;
  request: WireRequest;
  variants?: WireVariant[];
  /** Exotel applet ExoML reference shown alongside Exotel connect payload. */
  referenceXml?: string;
  response?: { status: number; body: unknown };
  error?: string;
}

export interface ClinicianNote {
  id: string;
  programId: string;
  clinicianId: string;
  text: string;
  createdAt: string;
}

export interface MissedCallRequest {
  id: string;
  elderId: string;
  from: string;
  receivedAt: string;
  callbackAt?: string;
  status: "pending" | "scheduled" | "placed" | "ignored";
}

export interface JobRun {
  id: string;
  key: string;
  ranAt: string;
  status: "ok" | "skipped" | "error";
  detail?: string;
}

export interface StoreData {
  version: 2 | 3;
  seededAt: string;
  /** @deprecated v1 field — migrated to elders[] */
  elder?: Elder;
  elders: Elder[];
  users: User[];
  familyLinks: FamilyLink[];
  invites: ElderInvite[];
  sessions: SessionRecord[];
  messages: WhatsAppMessage[];
  alerts: Alert[];
  events?: ProviderEvent[];
  consents?: ConsentRecord[];
  /** Processed Meta webhook event ids (idempotency). */
  whatsappWebhookSeen?: string[];
  /** v3 additive collections */
  elderExt?: Record<string, ElderExt>;
  clinicians?: Clinician[];
  programs?: Program[];
  callPlans?: CallPlan[];
  calls?: CallRecordV3[];
  /** Pending WhatsApp offer per elder (e.g. Sahara asked the family "call again?"). */
  familyPending?: Record<string, { offer: "recall"; at: string }>;
  callEvents?: CallEvent[];
  painScores?: PainScore[];
  medicineAcks?: MedicineAck[];
  voiceNotes?: VoiceNote[];
  contextSnapshots?: ContextSnapshot[];
  moodSignals?: MoodSignal[];
  memoryChecks?: MemoryCheck[];
  weeklySummaries?: WeeklySummary[];
  physioReports?: PhysioReport[];
  clinicianNotes?: ClinicianNote[];
  missedCallRequests?: MissedCallRequest[];
  jobs?: JobRun[];
  v3Telephony?: V3TelephonySlice;
  /** Per-call ordered trace for GET /api/v3/calls/:id/trace */
  callTraces?: Record<string, import("@/v3/contracts/p3").P3CallTraceRecord>;
}
