import type { FlowState } from "@/v3/contracts";
import { readStore, updateStore } from "@/lib/server/store";
import type { StoreData, TelephonySchedule, V3TelephonySlice } from "@/lib/types";

export type TelephonyScheduleKind = TelephonySchedule["kind"];

export type { TelephonySchedule, V3TelephonySlice };

function emptySlice(): V3TelephonySlice {
  return {
    flowByCallId: {},
    callSidToCallId: {},
    pendingGather: {},
    schedules: [],
    missedCallsToday: {},
  };
}

export function getTelephonySlice(): V3TelephonySlice {
  const data = readStore();
  if (!data.v3Telephony) {
    updateStore((d) => {
      if (!d.v3Telephony) d.v3Telephony = emptySlice();
    });
  }
  return readStore().v3Telephony ?? emptySlice();
}

export function withTelephonySlice<T>(fn: (slice: V3TelephonySlice) => T): T {
  return updateStore((data) => {
    if (!data.v3Telephony) data.v3Telephony = emptySlice();
    return fn(data.v3Telephony);
  });
}

export function saveFlowState(callId: string, state: FlowState): void {
  withTelephonySlice((slice) => {
    slice.flowByCallId[callId] = state;
  });
}

export function loadFlowState(callId: string): FlowState | undefined {
  return getTelephonySlice().flowByCallId[callId];
}

export function bindCallSid(callSid: string, callId: string): void {
  withTelephonySlice((slice) => {
    slice.callSidToCallId[callSid] = callId;
  });
}

export function callIdForSid(callSid: string): string | undefined {
  return getTelephonySlice().callSidToCallId[callSid];
}

export function setPendingGather(callId: string, promptId: string, lang: string): void {
  withTelephonySlice((slice) => {
    slice.pendingGather[callId] = { promptId, lang };
  });
}

export function getPendingGather(callId: string): { promptId: string; lang: string } | undefined {
  return getTelephonySlice().pendingGather[callId];
}

export function scheduleTelephonyJob(entry: Omit<TelephonySchedule, "id"> & { id?: string }): TelephonySchedule {
  const id = entry.id ?? `tel-${entry.kind}-${entry.callId}-${entry.runAt}`;
  const row: TelephonySchedule = { ...entry, id };
  withTelephonySlice((slice) => {
    slice.schedules = slice.schedules.filter((s) => !(s.kind === entry.kind && s.callId === entry.callId && !s.runAt));
    slice.schedules.push(row);
    const over = slice.schedules.length - 100;
    if (over > 0) slice.schedules.splice(0, over);
  });
  return row;
}

export function clearTelephonyForTests(): void {
  updateStore((data) => {
    data.v3Telephony = emptySlice();
  });
}

void ({} as StoreData);