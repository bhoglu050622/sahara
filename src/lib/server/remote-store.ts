import { Redis } from "@upstash/redis";
import type { StoreData } from "@/lib/types";
import { getStorePrefix } from "./store-context";

/**
 * Optional shared store for serverless hosting (Vercel), where instances don't share /tmp.
 * Enabled only when Upstash / Vercel KV REST env vars are present; docker compose and tests
 * keep the plain file store and need no keys.
 *
 * Layout: one Redis hash per collection (field = record id, value = {t, r}), so concurrent
 * instances only ever write the records they changed (no whole-document overwrites).
 */
export const COLLECTIONS = ["elders", "users", "familyLinks", "invites", "sessions", "messages", "alerts", "events"] as const;

/**
 * Everything else that must survive across serverless instances. Before these were persisted, the v3 phone
 * flow (calls, callPlans, flow state) lived only in one lambda's memory and was wiped by the next syncStore(),
 * so the voice gateway's /gateway/start and /input calls got 422 "unknown call" and the phone call dropped.
 */
export const EXTRA_ARRAY_COLLECTIONS = [
  "consents",
  "clinicians",
  "programs",
  "callPlans",
  "calls",
  "callEvents",
  "painScores",
  "medicineAcks",
  "voiceNotes",
  "contextSnapshots",
  "moodSignals",
  "memoryChecks",
  "weeklySummaries",
  "physioReports",
  "clinicianNotes",
  "missedCallRequests",
  "jobs",
  "v3Telephony.schedules",
] as const;
/** Record<string, V> slices: one hash field per key. */
export const MAP_COLLECTIONS = [
  "elderExt",
  "callTraces",
  "v3Telephony.flowByCallId",
  "v3Telephony.callSidToCallId",
  "v3Telephony.pendingGather",
  "v3Telephony.missedCallsToday",
] as const;
const ARRAYS: readonly string[] = [...COLLECTIONS, ...EXTRA_ARRAY_COLLECTIONS];
const MAPS: readonly string[] = MAP_COLLECTIONS;
const ALL: readonly string[] = [...ARRAYS, ...MAPS];
type Collection = string;
type Rec = Record<string, unknown>;
interface Wrapped {
  t: number;
  r: Rec;
}

const key = (c: string) => `${getStorePrefix()}:${c}`;
const metaKey = () => `${getStorePrefix()}:meta`;
const seedLockKey = () => `${getStorePrefix()}:seedlock`;

let client: Redis | null | undefined;
export function redis(): Redis | null {
  if (client !== undefined) return client;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  client = url && token ? new Redis({ url, token, automaticDeserialization: false, retry: { retries: 2, backoff: (n) => 100 * (n + 1) } }) : null;
  return client;
}

export function remoteEnabled() {
  return !!redis();
}

function idOf(c: Collection, r: Rec, i: number): string {
  if (c === "invites") return String(r.code);
  if (r && r.id !== undefined && r.id !== null) return String(r.id);
  if (c === "contextSnapshots") return String(r.elderId) + "|" + String(r.date);
  return "#" + i;
}

function getPath(data: StoreData, c: string): unknown {
  let cur: unknown = data;
  for (const part of c.split(".")) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function setPath(data: StoreData, c: string, value: unknown): void {
  const parts = c.split(".");
  let cur = data as unknown as Record<string, unknown>;
  for (const part of parts.slice(0, -1)) {
    if (!cur[part] || typeof cur[part] !== "object") cur[part] = {};
    cur = cur[part] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]] = value;
}

/** Per-record JSON as last seen in Redis, used to work out what this instance changed. */
export interface Baseline {
  json: Map<string, string>; // `${collection}\u0000${id}` -> JSON of record
  order: Map<string, number>; // same key -> sort value
  seededAt?: string;
}

/** HGETALL comes back as a flat [field, value, ...] array when auto-deserialization is off. */
function asObject(v: unknown): Record<string, unknown> {
  if (Array.isArray(v)) {
    const o: Record<string, unknown> = {};
    for (let i = 0; i + 1 < v.length; i += 2) o[String(v[i])] = v[i + 1];
    return o;
  }
  return (v as Record<string, unknown>) ?? {};
}

function parse(v: unknown): Wrapped | null {
  try {
    return typeof v === "string" ? (JSON.parse(v) as Wrapped) : (v as Wrapped);
  } catch {
    return null;
  }
}

/** Loads the shared store. Returns null when Redis is empty (caller seeds). */
export async function loadRemote(): Promise<{ data: StoreData; base: Baseline } | null> {
  const r = redis()!;
  const p = r.pipeline();
  p.hgetall(metaKey());
  for (const c of ALL) p.hgetall(key(c));
  const [meta, ...cols] = ((await p.exec()) as unknown[]).map(asObject);
  if (!meta || !meta.seededAt) return null;
  const base: Baseline = { json: new Map(), order: new Map(), seededAt: String(meta.seededAt) };
  const data = { version: 2, seededAt: String(meta.seededAt) } as StoreData;
  data.v3Telephony = { flowByCallId: {}, callSidToCallId: {}, pendingGather: {}, schedules: [], missedCallsToday: {} };
  ALL.forEach((c, i) => {
    const raw = cols[i] ?? {};
    if (MAPS.includes(c)) {
      const obj: Record<string, unknown> = {};
      for (const [field, v] of Object.entries(raw)) {
        const w = parse(v);
        if (!w || w.r === undefined) continue;
        obj[field] = w.r;
        const k = `${c}\u0000${field}`;
        base.json.set(k, JSON.stringify(w.r));
        base.order.set(k, w.t);
      }
      setPath(data, c, obj);
      return;
    }
    const rows = Object.entries(raw)
      .map(([field, v]) => ({ field, w: parse(v) }))
      .filter((x): x is { field: string; w: Wrapped } => !!x.w && !!x.w.r);
    rows.sort((a, b) => a.w.t - b.w.t);
    setPath(data, c, rows.map((x) => x.w.r));
    for (const { field, w } of rows) {
      const k = `${c}\u0000${field}`;
      base.json.set(k, JSON.stringify(w.r));
      base.order.set(k, w.t);
    }
  });
  return { data, base };
}

/** Writes only what changed since `base` (new/changed records, deletions). Mutates base to match. */
export async function pushChanges(data: StoreData, base: Baseline, { seed = false } = {}): Promise<number> {
  const r = redis()!;
  const p = r.pipeline();
  let n = 0;
  const now = Date.now();
  for (const c of ALL) {
    const value = getPath(data, c);
    const entries: [string, unknown][] = MAPS.includes(c)
      ? Object.entries((value && typeof value === "object" ? value : {}) as Record<string, unknown>).filter(([, v]) => v !== undefined)
      : ((Array.isArray(value) ? value : []) as Rec[]).map((rec, i) => [idOf(c, rec, i), rec]);
    const seen = new Set<string>();
    const sets: Record<string, string> = {};
    entries.forEach(([id, rec], i) => {
      const k = `${c}\u0000${id}`;
      seen.add(k);
      const json = JSON.stringify(rec);
      if (base.json.get(k) === json) return;
      const t = base.order.get(k) ?? (seed ? i : now + i / 1000);
      sets[id] = JSON.stringify({ t, r: rec });
      base.json.set(k, json);
      base.order.set(k, t);
    });
    if (Object.keys(sets).length) {
      p.hset(key(c), sets);
      n += Object.keys(sets).length;
    }
    const gone = [...base.json.keys()].filter((k) => k.startsWith(`${c}\u0000`) && !seen.has(k));
    if (gone.length) {
      p.hdel(key(c), ...gone.map((k) => k.slice(c.length + 1)));
      for (const k of gone) {
        base.json.delete(k);
        base.order.delete(k);
      }
      n += gone.length;
    }
  }
  if (data.seededAt !== base.seededAt) {
    p.hset(metaKey(), { seededAt: data.seededAt });
    base.seededAt = data.seededAt;
    n++;
  }
  if (n) await p.exec();
  return n;
}

/** Only one instance seeds an empty Redis; the rest wait for it. */
export async function trySeedLock(): Promise<boolean> {
  const ok = await redis()!.set(seedLockKey(), "1", { nx: true, ex: 30 });
  return ok === "OK";
}

export function emptyBaseline(): Baseline {
  return { json: new Map(), order: new Map() };
}
