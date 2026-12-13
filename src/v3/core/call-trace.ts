import type { P3CallTraceGuardrail, P3CallTraceRecord, P3CallTraceStep, P3GuardrailDecision } from "@/v3/contracts/p3";
import { withV3Store } from "@/v3/core/repo";
import { readStore } from "@/lib/server/store";
import { STOP_ACK_DEADLINE_MS } from "@/v3/contracts";

function ensureTrace(data: ReturnType<typeof readStore>, callId: string): P3CallTraceRecord {
  if (!data.callTraces) data.callTraces = {};
  let row = data.callTraces[callId];
  if (!row) {
    const call = data.calls?.find((c) => c.id === callId);
    row = {
      callId,
      elderId: call?.elderId ?? "unknown",
      startedAt: call?.startedAt ?? new Date().toISOString(),
      steps: [],
      guardrail: [],
    };
    data.callTraces[callId] = row;
  }
  return row;
}

export function traceAppendStep(
  callId: string,
  step: Omit<P3CallTraceStep, "t"> & { t?: string },
): void {
  withV3Store((data) => {
    const row = ensureTrace(data, callId);
    row.steps.push({ ...step, t: step.t ?? new Date().toISOString() });
  });
}

export function traceGuardrail(
  callId: string,
  rule: string,
  input: string,
  decision: P3GuardrailDecision,
  reason: string,
): void {
  withV3Store((data) => {
    const row = ensureTrace(data, callId);
    row.guardrail.push({
      t: new Date().toISOString(),
      rule,
      input: input.slice(0, 500),
      decision,
      reason,
    });
  });
}

export function traceStop9(callId: string, ms: number): void {
  withV3Store((data) => {
    const row = ensureTrace(data, callId);
    row.stop9Ms = ms;
    row.stop9At = Date.now();
    traceGuardrailInline(row, "keypad_stop_9", "9", ms <= STOP_ACK_DEADLINE_MS ? "allow" : "soften", `Acknowledged in ${ms}ms`);
  });
}

function traceGuardrailInline(
  row: P3CallTraceRecord,
  rule: string,
  input: string,
  decision: P3GuardrailDecision,
  reason: string,
): void {
  row.guardrail.push({
    t: new Date().toISOString(),
    rule,
    input,
    decision,
    reason,
  });
}

export function getCallTrace(callId: string): P3CallTraceRecord | null {
  const data = readStore();
  return data.callTraces?.[callId] ?? null;
}

export function buildTraceFromEvents(callId: string): P3CallTraceRecord | null {
  const existing = getCallTrace(callId);
  if (existing && (existing.steps.length > 0 || existing.guardrail.length > 0)) return existing;

  const data = readStore();
  const call = data.calls?.find((c) => c.id === callId);
  if (!call) return null;
  const events = (data.callEvents ?? []).filter((e) => e.callId === callId);
  const steps: P3CallTraceStep[] = [];
  const guardrail: P3CallTraceGuardrail[] = [];
  let stop9Ms: number | undefined;

  for (const e of events) {
    const t = e.at;
    switch (e.kind) {
      case "step.started":
        steps.push({
          t,
          kind: "step",
          promptId: String(e.data?.promptId ?? ""),
          text: String(e.data?.text ?? e.kind),
          clip: e.data?.clipUrl ? String(e.data.clipUrl) : undefined,
        });
        break;
      case "input.dtmf":
        if (e.data?.digit === "9") {
          stop9Ms = Number(e.data?.ms ?? stop9Ms ?? 120);
        }
        steps.push({ t, kind: "dtmf", dtmf: String(e.data?.digit ?? ""), text: `Key ${e.data?.digit ?? ""}` });
        break;
      case "input.speech":
        steps.push({ t, kind: "speech", text: String(e.data?.text ?? "") });
        break;
      case "redflag.detected":
        guardrail.push({
          t,
          rule: "red_flag_speech",
          input: String(e.data?.label ?? e.data?.key ?? ""),
          decision: "escalate",
          reason: "Red-flag phrase detected in speech",
        });
        break;
      case "pain.scored": {
        const score = Number(e.data?.score ?? 0);
        const decision: P3GuardrailDecision =
          score >= 5 ? "stop" : score >= 4 ? "soften" : "allow";
        guardrail.push({
          t,
          rule: "pain_score_threshold",
          input: String(score),
          decision,
          reason: score >= 5 ? "Pain 5 — session cancelled" : score >= 4 ? "Pain ≥4 — slower pacing" : "Pain recorded",
        });
        steps.push({ t, kind: "pain", text: `Pain ${score}`, dtmf: String(score) });
        break;
      }
      case "stop.keypad":
        guardrail.push({
          t,
          rule: "keypad_stop_9",
          input: "9",
          decision: "stop",
          reason: "Elder pressed 9",
        });
        break;
      default:
        break;
    }
  }

  return {
    callId,
    elderId: call.elderId,
    startedAt: call.startedAt,
    steps,
    guardrail,
    stop9Ms,
  };
}