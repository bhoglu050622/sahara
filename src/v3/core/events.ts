import { randomUUID } from "node:crypto";
import type { CallEvent, CallEventDraft, Carrier } from "@/v3/contracts";
import { onCallEvent } from "@/v3/messaging/subscriber";
import { withV3Store } from "@/v3/core/repo";
import { readStore } from "@/lib/server/store";

const listeners = new Set<(e: CallEvent) => void>();
let nextSseId = 1;

function ensureEvents(data: ReturnType<typeof readStore>) {
  if (!data.callEvents) data.callEvents = [];
}

export function emit(callId: string, carrier: Carrier, draft: CallEventDraft): CallEvent {
  return withV3Store((data) => {
    ensureEvents(data);
    const call = data.calls?.find((c) => c.id === callId);
    const dataElder =
      typeof draft.data?.elderId === "string" ? (draft.data.elderId as string) : undefined;
    const elderId = call?.elderId ?? dataElder ?? data.elders[0]?.id ?? "unknown";
    const persisted = data.callEvents!.reduce((max, row) => Math.max(max, row.sseId ?? 0), 0);
    if (persisted >= nextSseId) nextSseId = persisted + 1;
    const sseId = nextSseId++;
    const event: CallEvent = {
      ...draft,
      id: randomUUID(),
      sseId,
      callId,
      elderId,
      carrier,
      at: new Date().toISOString(),
    };
    data.callEvents!.push(event);
    const over = data.callEvents!.length - 5000;
    if (over > 0) data.callEvents!.splice(0, over);
    for (const fn of listeners) {
      try {
        fn(event);
      } catch {
        // ignore
      }
    }
    void onCallEvent(event).catch(() => undefined);
    return event;
  });
}

export function subscribe(fn: (e: CallEvent) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function recent(elderId: string, n: number): CallEvent[] {
  const events = readStore().callEvents ?? [];
  return events.filter((e) => e.elderId === elderId).slice(-n);
}

/** Demo clock / reset — bump dashboard subscribers without a call id. */
export function emitStateChanged(elderId: string, reason: string, carrier: Carrier = "fake"): CallEvent {
  return emit(`state-${elderId}`, carrier, {
    kind: "state.changed",
    data: { elderId, reason },
  });
}