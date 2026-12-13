import type { Carrier, CallPlan, FlowState, StopReason } from "@/v3/contracts";
import type { SessionRecord, SessionStatus } from "@/lib/types";
import { readStore, updateStore } from "@/lib/server/store";
import { dateKey } from "@/lib/dates";

function mapStatus(phase: FlowState["phase"], stopReason?: StopReason): SessionStatus {
  if (phase === "ended") return "completed";
  if (phase === "no_answer") return "no_response";
  if (phase === "stopped" || phase === "calm_check" || phase === "red_flag") return "stopped";
  if (stopReason === "tired_rest") return "skipped";
  return "incomplete";
}

export function writeLegacySession(input: {
  callId: string;
  elderId: string;
  carrier: Carrier;
  plan: CallPlan;
  state: FlowState;
  startedAt: string;
  endedAt?: string;
}): SessionRecord {
  const store = readStore();
  const existing = store.sessions.find((s) => s.id === input.callId);
  const source = input.carrier === "browser" ? "browser" : "phone";
  const status = mapStatus(input.state.phase, input.state.stopReason);
  const session: SessionRecord = existing ?? {
    id: input.callId,
    elderId: input.elderId,
    date: input.plan.date || dateKey(new Date(input.startedAt)),
    status,
    routine: "standard",
    painBefore: null,
    painAfter: null,
    exercisesDone: 0,
    exercisesTotal: input.plan.exercises.length * 2,
    exercises: [],
    redFlag: null,
    concerns: [],
    tomorrowConfirmed: null,
    keypadUsed: input.carrier !== "browser" && input.carrier !== "fake",
    startedAt: input.startedAt,
    endedAt: input.endedAt ?? new Date().toISOString(),
    transcript: [],
    source,
  };
  session.status = status;
  session.endedAt = input.endedAt ?? session.endedAt;
  session.source = source;

  updateStore((data) => {
    const idx = data.sessions.findIndex((s) => s.id === input.callId);
    if (idx >= 0) data.sessions[idx] = session;
    else data.sessions.push(session);
  });
  return session;
}

export function linkLegacySessionId(callId: string, legacyId: string): void {
  void legacyId;
  void callId;
}