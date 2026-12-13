// OWNER: Agent A — function port types for parallel agents.
import type {
  AskAnswer,
  CallEvent,
  CallPlan,
  CallRecordV3,
  Carrier,
  Clinician,
  ContextSnapshot,
  ElderExt,
  ExerciseDef,
  FlowInput,
  FlowOutput,
  FlowState,
  PainScore,
  Program,
  PromptId,
  Tri,
  UiLang,
  VoiceNote,
} from "@/v3/contracts";

export type StartFlow = (plan: CallPlan, callId: string) => FlowOutput;
export type StepFlow = (s: FlowState, i: FlowInput) => FlowOutput;

export type ResolvePlanInput = {
  elder: { id: string; name: string };
  ext: ElderExt;
  program?: Program;
  library: ExerciseDef[];
  history: CallRecordV3[];
  pain: PainScore[];
  context?: ContextSnapshot;
  voiceNote?: VoiceNote;
  date: string;
};
export type ResolvePlan = (input: ResolvePlanInput) => CallPlan;

export type RenderPrompt = (id: PromptId, lang: "hi" | "pa" | "en", params?: Record<string, string | number>) => string;

export type RedFlag = { key: string; label: Tri };
export type ClassifySpeech = (
  text: string,
  lang: "hi" | "pa" | "en",
) => { stop: boolean; redFlag?: RedFlag };

export type GetAdapter = (carrier?: Carrier) => {
  carrier: Carrier;
  capabilities: { liveVoice: boolean; dtmf: boolean; inboundMissedCall: boolean };
  placeCall: (i: {
    elderId: string;
    to: string;
    callId: string;
    planId: string;
  }) => Promise<{ placed: boolean; providerCallSid?: string; error?: string }>;
};
export type StartCall = (
  elderId: string,
  reason: CallRecordV3["reason"],
) => Promise<{ callId: string; carrier: Carrier; placed: boolean }>;
export type DeliverInput = (callId: string, input: FlowInput) => Promise<FlowOutput>;

export type OnCallEvent = (e: CallEvent) => Promise<void>;
export type AskSahara = (elderId: string, question: string, lang: UiLang) => Promise<AskAnswer>;
export type GetContext = (elderId: string, date: string) => Promise<ContextSnapshot>;

export interface JobRun {
  id: string;
  key: string;
  ranAt: string;
  status: "ok" | "skipped" | "error";
  detail?: string;
}
export type RunDueJobs = (now: Date) => Promise<JobRun[]>;

export type EmitCallEvent = (
  callId: string,
  carrier: Carrier,
  draft: import("@/v3/contracts").CallEventDraft,
) => CallEvent;
export type SubscribeCallEvents = (fn: (e: CallEvent) => void) => () => void;
export type RecentCallEvents = (elderId: string, n: number) => CallEvent[];
