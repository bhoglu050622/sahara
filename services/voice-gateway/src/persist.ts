import { redis, remoteEnabled } from "@/lib/server/remote-store";

export type PersistedTurn = {
  atMs: number;
  speaker: "elder" | "sahara";
  text: string;
  via?: "voice" | "keypad";
  confidence?: number;
  latencyMs?: number;
};

export type CallPersistState = {
  callId: string;
  elderId: string;
  startedAt: string;
  turns: PersistedTurn[];
};

const memory = new Map<string, CallPersistState>();

const TTL_SEC = 2 * 60 * 60;

function key(callId: string): string {
  return `call:${callId}`;
}

export async function loadCallState(callId: string): Promise<CallPersistState | null> {
  const local = memory.get(callId);
  if (local) return local;
  const r = redis();
  if (!r) return null;
  const raw = await r.get<string>(key(callId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CallPersistState;
  } catch {
    return null;
  }
}

export async function saveCallState(state: CallPersistState): Promise<void> {
  memory.set(state.callId, state);
  const r = redis();
  if (!r) return;
  await r.set(key(state.callId), JSON.stringify(state), { ex: TTL_SEC });
}

export async function appendTurn(callId: string, turn: PersistedTurn): Promise<void> {
  let state = memory.get(callId);
  if (!state) {
    state = {
      callId,
      elderId: "",
      startedAt: new Date().toISOString(),
      turns: [],
    };
    memory.set(callId, state);
  }
  state.turns.push(turn);
  if (remoteEnabled()) await saveCallState(state);
}

/** @internal tests */
export function resetCallPersistForTests(): void {
  memory.clear();
}