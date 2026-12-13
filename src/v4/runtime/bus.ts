// OWNER: Track A. Signatures are a contract; internals may be replaced (keep exports).
import type { V4Event, V4EventInput } from "@/v4/contracts";
import { getModeSync } from "./mode";

type Listener = (e: V4Event) => void;
interface BusState { listeners: Set<Listener>; recent: V4Event[] }
const g = globalThis as unknown as { __saharaV4Bus?: BusState };
const state: BusState = (g.__saharaV4Bus ??= { listeners: new Set(), recent: [] });
const RECENT_MAX = 200;

export function publishEvent<T extends Record<string, unknown>>(input: V4EventInput<T>): V4Event<T> {
  const event: V4Event<T> = {
    ...input,
    id: crypto.randomUUID(),
    ts: new Date().toISOString(),
    demo: input.demo ?? getModeSync() === "demo",
  };
  state.recent.push(event as V4Event);
  if (state.recent.length > RECENT_MAX) state.recent.splice(0, state.recent.length - RECENT_MAX);
  for (const l of state.listeners) {
    try { l(event as V4Event); } catch { /* listener errors never break publishers */ }
  }
  return event;
}

export function subscribe(listener: Listener): () => void {
  state.listeners.add(listener);
  return () => { state.listeners.delete(listener); };
}

export function recentEvents(limit = 50): V4Event[] {
  return state.recent.slice(-limit);
}

export function clearEvents(): void {
  state.recent.length = 0;
}
