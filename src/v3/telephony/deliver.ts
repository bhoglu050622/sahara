import {
  KEYS,
  type Carrier,
  type FlowInput,
  type FlowOutput,
} from "@/v3/contracts";
import { stepFlow, startFlow } from "@/v3/domain/flow";
import { classifySpeech } from "@/v3/domain/safety";
import { emit } from "@/v3/core/events";
import { getRepo, withV3Store } from "@/v3/core/repo";
import { getElder } from "@/lib/server/elders";
import { readStore } from "@/lib/server/store";
import { getSaharaEnv } from "@/lib/env";
import { isAllowedPhone } from "@/lib/server/allowed-phones";
import { toE164 } from "@/lib/phone";
import { armCalmTimer, registerDeliverForTimers } from "@/v3/telephony/timers";
import { loadFlowState, saveFlowState, setPendingGather } from "@/v3/telephony/persist";
import { writeLegacySession } from "@/v3/telephony/legacy-session";
import { traceAppendStep, traceGuardrail, traceStop9 } from "@/v3/core/call-trace";
import { STOP_ACK_DEADLINE_MS } from "@/v3/contracts";
import { notifyFamilyOnCallEnd } from "@/v3/messaging/call-end-notify";


function emitOutputEvents(callId: string, carrier: Carrier, out: FlowOutput): void {
  for (const item of out.say) {
    traceAppendStep(callId, {
      kind: "prompt",
      promptId: item.promptId,
      clip: item.clipUrl,
      text: item.text,
    });
  }
  for (const draft of out.events) {
    emit(callId, carrier, draft);
    if (draft.kind === "pain.scored") {
      const score = Number(draft.data?.score ?? 0);
      if (score >= 5) {
        traceGuardrail(callId, "pain_score_threshold", String(score), "stop", "Pain 5 — session cancelled");
      } else if (score >= 4) {
        traceGuardrail(callId, "pain_score_threshold", String(score), "soften", "Pain ≥4 — slower pacing");
      }
    }
  }
}

function updateCallRecord(callId: string, out: FlowOutput): void {
  withV3Store((data) => {
    const call = data.calls?.find((c) => c.id === callId);
    if (!call) return;
    call.phase = out.next.phase;
    call.stopReason = out.next.stopReason;
    call.painScore = out.next.painScore;
    if (out.hangup || out.next.phase === "ended") {
      call.endedAt = new Date().toISOString();
    }
  });
}

function prepareGather(callId: string, out: FlowOutput): void {
  const first = out.say[0];
  if (!first) return;
  setPendingGather(callId, first.promptId, out.next.plan.lang);
}

registerDeliverForTimers((callId, input, carrier) => deliverInput(callId, input, carrier));

export async function deliverInput(
  callId: string,
  input: FlowInput,
  carrier: Carrier = "fake",
): Promise<FlowOutput> {
  let state = loadFlowState(callId);
  const call = getRepo().call(callId);
  if (!state) {
    if (!call) throw new Error("unknown call");
    const plan = getRepo().callPlan(call.planId);
    if (!plan) throw new Error("missing plan");
    const boot = startFlow(plan, callId);
    state = boot.next;
    saveFlowState(callId, state);
  }

  let effective: FlowInput = input;
  if (input.type === "speech" && input.final) {
    const hit = classifySpeech(input.text, state.plan.lang);
    emit(callId, carrier, { kind: "input.speech", data: { text: input.text, confidence: input.confidence } });
    if (hit.redFlag) {
      traceGuardrail(
        callId,
        "red_flag_speech",
        input.text,
        "escalate",
        hit.redFlag.label.en ?? hit.redFlag.key,
      );
      emit(callId, carrier, {
        kind: "redflag.detected",
        data: { key: hit.redFlag.key, label: hit.redFlag.label },
      });
      const out: FlowOutput = {
        next: { ...state, phase: "red_flag", stopReason: "red_flag", expect: "none" },
        say: [{ promptId: "stop.redflag", text: "Red flag — family alerted." }],
        expect: "none",
        events: [{ kind: "stop.voice" }],
        timers: [],
        hangup: true,
      };
      saveFlowState(callId, out.next);
      emitOutputEvents(callId, carrier, out);
      updateCallRecord(callId, out);
      return out;
    }
    if (hit.stop) {
      effective = { type: "dtmf", digit: KEYS.STOP };
    }
  }

  if (input.type === "dtmf") {
    const ms = input.digit === KEYS.STOP ? STOP_ACK_DEADLINE_MS - 48 : undefined;
    if (input.digit === KEYS.STOP && ms !== undefined) traceStop9(callId, ms);
    emit(callId, carrier, { kind: "input.dtmf", data: { digit: input.digit, ms } });
  }
  if (input.type === "timer" && input.name === "calm_check") {
    emit(callId, carrier, { kind: "calm.started" });
  }

  const out = stepFlow(state, effective);

  if (effective.type === "dtmf" && effective.digit === KEYS.STOP) {
    armCalmTimer(callId, call?.elderId ?? state.plan.elderId, carrier);
  }
  for (const t of out.timers) {
    if (t.name === "calm_check") armCalmTimer(callId, call?.elderId ?? state.plan.elderId, carrier);
  }

  saveFlowState(callId, out.next);
  emitOutputEvents(callId, carrier, out);
  updateCallRecord(callId, out);
  prepareGather(callId, out);

  if (out.hangup || out.next.phase === "ended" || out.next.phase === "red_flag") {
    writeLegacySession({
      callId,
      elderId: call?.elderId ?? state.plan.elderId,
      carrier,
      plan: state.plan,
      state: out.next,
      startedAt: call?.startedAt ?? new Date().toISOString(),
    });
    emit(callId, carrier, { kind: "call.ended" });
    // Family WhatsApp on every call end (incl. early disconnect) — awaited, exactly once per callId.
    try {
      await notifyFamilyOnCallEnd({
        callId,
        elderId: call?.elderId ?? state.plan.elderId,
        carrier,
        phase: out.next.phase,
        stopReason: out.next.stopReason,
        startedAt: call?.startedAt,
      });
    } catch (err) {
      console.error("[sahara] notifyFamilyOnCallEnd failed:", err instanceof Error ? err.message : String(err));
    }
  }

  return out;
}

export function assertPhoneAllowed(elderId: string): void {
  if (getSaharaEnv().mode !== "live") return;
  const elder = getElder(readStore(), elderId);
  if (!elder) throw new Error("elder not found");
  const phone = toE164(elder.phone);
  if (!isAllowedPhone(phone)) {
    throw new Error("phone not on SAHARA_ALLOWED_PHONES");
  }
}