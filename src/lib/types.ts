export type Language = "hindi" | "hinglish" | "bengali_hindi" | "punjabi_hindi";
export type Condition = "knee_pain" | "back_pain" | "hand_fracture" | "general_strength";
export type PainLevel = "low" | "medium" | "high";
export type SessionStatus = "completed" | "skipped" | "rescheduled" | "stopped" | "no_response";
export type Routine = "standard" | "gentle";
export type InputVia = "voice" | "typed" | "tap" | "keypad";

export interface Elder {
  id: string;
  name: string;
  salutation: string;
  phone: string;
  language: Language;
  callTime: string;
  condition: Condition;
  city: string;
  familyName: string;
  familyRelation: string;
  familyWhatsapp: string;
  updatedAt: string;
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
}

export type RedFlagCategory = "chest" | "breath" | "dizzy" | "fall" | "sharp_pain" | "bleeding" | "keypad_pain";

export interface RedFlag {
  category: RedFlagCategory;
  term: string;
  quote: string;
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
}

export interface Alert {
  id: string;
  elderId: string;
  sessionId: string | null;
  severity: "urgent" | "info";
  reason: string;
  quote: string;
  createdAt: string;
  acknowledged: boolean;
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

export interface StoreData {
  version: 1;
  seededAt: string;
  elder: Elder;
  sessions: SessionRecord[];
  messages: WhatsAppMessage[];
  alerts: Alert[];
  events?: ProviderEvent[];
}
