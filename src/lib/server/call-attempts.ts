import { redis } from "@/lib/server/remote-store";

export type CallAttemptState =
  | "queued"
  | "ringing"
  | "answered"
  | "in_progress"
  | "no_answer"
  | "busy"
  | "completed"
  | "failed";

export type CallAttemptMetrics = {
  turnGapMs: number[];
  stopLatencyMs: number | null;
  turnGapP50?: number;
  turnGapP95?: number;
};

export type CallAttempt = {
  id: string;
  elderId: string;
  toE164: string;
  provider: "vobiz";
  attemptNumber: number;
  state: CallAttemptState;
  vobizCallUuid?: string;
  createdAt: string;
  updatedAt: string;
  scheduledRetryAt?: string;
  metrics?: CallAttemptMetrics;
  goNoGoNotes?: string;
};

const memory = new Map<string, CallAttempt>();
const byVobizUuid = new Map<string, string>();

const TTL_SEC = 48 * 60 * 60;
const RETRY_DELAY_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 3;

function attemptKey(id: string): string {
  return `call-attempt:${id}`;
}

function percentile(sorted: number[], p: number): number | undefined {
  if (sorted.length === 0) return undefined;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

export function finalizeAttemptMetrics(metrics: CallAttemptMetrics): CallAttemptMetrics {
  const sorted = [...metrics.turnGapMs].sort((a, b) => a - b);
  return {
    ...metrics,
    turnGapP50: percentile(sorted, 50),
    turnGapP95: percentile(sorted, 95),
  };
}

async function persist(attempt: CallAttempt): Promise<void> {
  memory.set(attempt.id, attempt);
  if (attempt.vobizCallUuid) byVobizUuid.set(attempt.vobizCallUuid, attempt.id);
  const r = redis();
  if (!r) return;
  await r.set(attemptKey(attempt.id), JSON.stringify(attempt), { ex: TTL_SEC });
}

export async function createCallAttempt(input: {
  id: string;
  elderId: string;
  toE164: string;
  attemptNumber: number;
  vobizCallUuid?: string;
}): Promise<CallAttempt> {
  const now = new Date().toISOString();
  const attempt: CallAttempt = {
    id: input.id,
    elderId: input.elderId,
    toE164: input.toE164,
    provider: "vobiz",
    attemptNumber: input.attemptNumber,
    state: "queued",
    vobizCallUuid: input.vobizCallUuid,
    createdAt: now,
    updatedAt: now,
    metrics: { turnGapMs: [], stopLatencyMs: null },
  };
  await persist(attempt);
  return attempt;
}

export function getCallAttempt(id: string): CallAttempt | null {
  return memory.get(id) ?? null;
}

export function getCallAttemptByVobizUuid(uuid: string): CallAttempt | null {
  const id = byVobizUuid.get(uuid);
  return id ? memory.get(id) ?? null : null;
}

export async function updateCallAttemptState(
  id: string,
  state: CallAttemptState,
  patch: Partial<CallAttempt> = {},
): Promise<CallAttempt | null> {
  const existing = memory.get(id);
  if (!existing) return null;
  const next: CallAttempt = {
    ...existing,
    ...patch,
    state,
    updatedAt: new Date().toISOString(),
  };
  await persist(next);
  return next;
}

export function mapVobizEventToState(event: string, callStatus?: string): CallAttemptState | null {
  const ev = event.trim();
  if (ev === "Ring") return "ringing";
  if (ev === "StartApp") return "answered";
  if (ev === "Hangup") {
    const st = (callStatus ?? "").toLowerCase();
    if (st.includes("no-answer") || st === "no_answer") return "no_answer";
    if (st === "busy") return "busy";
    return "completed";
  }
  if (ev === "StartStream") return "in_progress";
  if (ev === "StopStream") return "in_progress";
  return null;
}

export function shouldRetryNoAnswer(attempt: CallAttempt): boolean {
  return attempt.state === "no_answer" && attempt.attemptNumber < MAX_ATTEMPTS;
}

export function nextRetryAt(nowMs = Date.now()): string {
  return new Date(nowMs + RETRY_DELAY_MS).toISOString();
}

export function dueRetryAttempts(now = new Date()): CallAttempt[] {
  const t = now.getTime();
  return [...memory.values()].filter(
    (a) => a.scheduledRetryAt && a.state === "no_answer" && Date.parse(a.scheduledRetryAt) <= t,
  );
}

export async function recordAttemptMetrics(
  callId: string,
  patch: Partial<CallAttemptMetrics>,
): Promise<CallAttempt | null> {
  const existing = memory.get(callId);
  if (!existing) return null;
  const base = existing.metrics ?? { turnGapMs: [], stopLatencyMs: null };
  const merged: CallAttemptMetrics = finalizeAttemptMetrics({
    turnGapMs: patch.turnGapMs ? [...base.turnGapMs, ...patch.turnGapMs] : base.turnGapMs,
    stopLatencyMs: patch.stopLatencyMs ?? base.stopLatencyMs,
  });
  return updateCallAttemptState(callId, existing.state, { metrics: merged });
}

/** @internal tests */
export function resetCallAttemptsForTests(): void {
  memory.clear();
  byVobizUuid.clear();
}