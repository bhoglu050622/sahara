import { randomUUID } from "node:crypto";
import { MISSED_CALL_CALLBACK_MS, RETRY_AFTER_MS } from "@/v3/contracts";
import { getRepo } from "@/v3/core/repo";
import { deliverInput } from "@/v3/telephony/deliver";
import {
  getTelephonySlice,
  scheduleTelephonyJob,
  withTelephonySlice,
} from "@/v3/telephony/persist";
import { clearInProcessTimersForTests } from "@/v3/telephony/timers";
import { startCall } from "@/v3/telephony/start";

export { clearInProcessTimersForTests };

export function scheduleCallRetry(callId: string, elderId: string): void {
  const runAt = new Date(Date.now() + RETRY_AFTER_MS).toISOString();
  scheduleTelephonyJob({ kind: "call.retry", callId, elderId, runAt });
  getRepo().pushJob({
    id: randomUUID(),
    key: `call.retry.${callId}`,
    ranAt: new Date().toISOString(),
    status: "ok",
    detail: `scheduled@${runAt}`,
  });
}

export function scheduleMissedCallback(elderId: string, from: string): void {
  const runAt = new Date(Date.now() + MISSED_CALL_CALLBACK_MS).toISOString();
  scheduleTelephonyJob({
    kind: "missedcall.callback",
    callId: `callback-${elderId}-${Date.now()}`,
    elderId,
    runAt,
    payload: { from },
  });
  getRepo().pushJob({
    id: randomUUID(),
    key: `missedcall.callback.${elderId}`,
    ranAt: new Date().toISOString(),
    status: "ok",
    detail: `scheduled@${runAt}`,
  });
}

/** Invoked by E's jobs tick (exported for telephony tests). */
export async function runTelephonySchedules(now = new Date()): Promise<number> {
  const due = getTelephonySlice().schedules.filter((s) => s.runAt <= now.toISOString());
  let ran = 0;
  for (const job of due) {
    withTelephonySlice((slice) => {
      slice.schedules = slice.schedules.filter((s) => s.id !== job.id);
    });
    if (job.kind === "calm.timeout") {
      const carrier =
        getRepo().call(job.callId)?.carrier ??
        ("fake" as import("@/v3/contracts").Carrier);
      await deliverInput(job.callId, { type: "timer", name: "calm_check" }, carrier);
      ran++;
    } else if (job.kind === "call.retry") {
      await startCall(job.elderId, "retry");
      ran++;
    } else if (job.kind === "missedcall.callback") {
      await startCall(job.elderId, "callback");
      ran++;
    }
  }
  return ran;
}
