import { CALM_CHECK_DELAY_MS, type Carrier, type FlowInput } from "@/v3/contracts";
import { scheduleTelephonyJob } from "@/v3/telephony/persist";

const inProcessTimers = new Map<string, ReturnType<typeof setTimeout>>();
type DeliverFn = (callId: string, input: FlowInput, carrier: Carrier) => Promise<unknown>;

let deliverFn: DeliverFn | null = null;

export function registerDeliverForTimers(fn: DeliverFn): void {
  deliverFn = fn;
}

export function armCalmTimer(callId: string, elderId: string, carrier: Carrier): void {
  const runAt = new Date(Date.now() + CALM_CHECK_DELAY_MS).toISOString();
  scheduleTelephonyJob({ kind: "calm.timeout", callId, elderId, runAt });
  const existing = inProcessTimers.get(callId);
  if (existing) clearTimeout(existing);
  inProcessTimers.set(
    callId,
    setTimeout(() => {
      void deliverFn?.(callId, { type: "timer", name: "calm_check" }, carrier);
    }, CALM_CHECK_DELAY_MS),
  );
}

export function clearInProcessTimersForTests(): void {
  for (const t of inProcessTimers.values()) clearTimeout(t);
  inProcessTimers.clear();
}