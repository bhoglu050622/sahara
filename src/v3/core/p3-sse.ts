import type { CallEvent } from "@/v3/contracts";
import type { P3SseEnvelope, P3SseEventName } from "@/v3/contracts/p3";
import { STOP_ACK_DEADLINE_MS } from "@/v3/contracts";

export const SSE_REPLAY_CAP = 200;

export function mapCallEventToP3(
  e: CallEvent,
): { name: P3SseEventName | "heartbeat"; id: number; data: P3SseEnvelope } | null {
  const id = e.sseId ?? 0;
  const base: P3SseEnvelope = { callId: e.callId, at: e.at };

  switch (e.kind) {
    case "call.ringing":
      return { name: "call.started", id, data: { ...base, phase: "ringing" } };
    case "call.answered":
      return { name: "call.started", id, data: { ...base, phase: "in_session" } };
    case "step.started":
      return {
        name: "call.step",
        id,
        data: {
          ...base,
          promptId: e.data?.promptId,
          clip: e.data?.clipUrl,
          text: e.data?.text,
        },
      };
    case "input.dtmf": {
      const digit = String(e.data?.digit ?? "");
      if (digit === "9") {
        const ms = Number(e.data?.ms ?? STOP_ACK_DEADLINE_MS - 40);
        return { name: "call.stop9", id, data: { ...base, ms } };
      }
      return { name: "call.dtmf", id, data: { ...base, digit } };
    }
    case "pain.scored":
      return {
        name: "call.pain",
        id,
        data: { ...base, score: e.data?.score, move: e.data?.move },
      };
    case "redflag.detected":
      return {
        name: "call.guardrail",
        id,
        data: {
          ...base,
          rule: "red_flag_speech",
          decision: "escalate",
          reason: String(e.data?.label ?? e.data?.key ?? "red flag"),
        },
      };
    case "plan.adjusted":
      return {
        name: "call.guardrail",
        id,
        data: {
          ...base,
          rule: "pain_score_threshold",
          decision: "soften",
          reason: `Pain ${e.data?.score ?? ""} — plan slowed`,
        },
      };
    case "stop.keypad":
      return {
        name: "call.guardrail",
        id,
        data: { ...base, rule: "keypad_stop_9", decision: "stop", reason: "Key 9" },
      };
    case "call.ended":
      return {
        name: "call.ended",
        id,
        data: { ...base, minutes: e.data?.minutes, moves: e.data?.moves },
      };
    case "whatsapp.queued":
      return { name: "whatsapp.queued", id, data: { ...base, messageId: e.data?.messageId } };
    case "whatsapp.sent":
      return { name: "whatsapp.sent", id, data: { ...base, messageId: e.data?.messageId } };
    case "state.changed":
      return {
        name: "state.changed",
        id,
        data: { ...base, elderId: e.data?.elderId, reason: e.data?.reason },
      };
    case "summary.ready":
      return { name: "summary.ready", id, data: { ...base, summaryId: e.data?.summaryId } };
    default:
      return null;
  }
}

export function stateChangedEnvelope(elderId: string, reason: string): {
  name: P3SseEventName;
  data: P3SseEnvelope;
} {
  return {
    name: "state.changed",
    data: { at: new Date().toISOString(), elderId, reason },
  };
}