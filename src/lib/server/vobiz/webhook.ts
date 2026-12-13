import {
  dueRetryAttempts,
  getCallAttempt,
  getCallAttemptByVobizUuid,
  mapVobizEventToState,
  nextRetryAt,
  shouldRetryNoAnswer,
  updateCallAttemptState,
  type CallAttempt,
} from "@/lib/server/call-attempts";
import { placeVobizOutboundCall } from "@/lib/server/vobiz/client";
import { getElder } from "@/lib/server/elders";
import { readStore } from "@/lib/server/store";
import { randomUUID } from "node:crypto";

export type VobizWebhookForm = Record<string, string>;

export function resolveAttemptFromWebhook(form: VobizWebhookForm): CallAttempt | null {
  const callUuid = form.CallUUID ?? form.RequestUUID ?? "";
  if (callUuid) {
    const byUuid = getCallAttemptByVobizUuid(callUuid);
    if (byUuid) return byUuid;
  }
  const custom = form.CustomField ?? form.custom_field ?? "";
  if (custom) {
    try {
      const parsed = JSON.parse(custom) as { callId?: string };
      if (parsed.callId) return getCallAttempt(parsed.callId);
    } catch {
      /* ignore */
    }
  }
  return null;
}

export async function processVobizStatusWebhook(form: VobizWebhookForm): Promise<{ ok: true; attemptId?: string; state?: string }> {
  const event = form.Event ?? "";
  const callStatus = form.CallStatus ?? form.Status ?? "";
  const attempt = resolveAttemptFromWebhook(form);
  const mapped = mapVobizEventToState(event, callStatus);
  if (!attempt || !mapped) return { ok: true };

  const patch: Partial<CallAttempt> = {};
  if (form.CallUUID) patch.vobizCallUuid = form.CallUUID;

  let state = mapped;
  if (event === "Hangup" && (!form.AnswerTime || form.AnswerTime === "")) {
    state = "no_answer";
  }

  const updated = await updateCallAttemptState(attempt.id, state, patch);
  if (updated && state === "no_answer" && shouldRetryNoAnswer(updated)) {
    await updateCallAttemptState(updated.id, "no_answer", { scheduledRetryAt: nextRetryAt() });
  }
  return { ok: true, attemptId: attempt.id, state };
}

/** Retry scheduler hook (no-answer ×2 @ 5 min). */
export async function processVobizDueRetries(now = new Date()): Promise<{ retried: string[] }> {
  const due = dueRetryAttempts(now);
  const retried: string[] = [];
  const store = readStore();
  for (const attempt of due) {
    const elder = getElder(store, attempt.elderId);
    if (!elder) continue;
    const nextId = randomUUID();
    await placeVobizOutboundCall(elder, nextId);
    await updateCallAttemptState(attempt.id, "no_answer", { scheduledRetryAt: undefined, goNoGoNotes: "retry_scheduled" });
    retried.push(nextId);
  }
  return { retried };
}