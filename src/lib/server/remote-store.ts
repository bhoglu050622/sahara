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
type Collection = (typeof COLLECTIONS)[number];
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

const idOf = (c: Collection, r: Rec) => String(c === "invites" ? r.code : r.id);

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
  for (const c of COLLECTIONS) p.hgetall(key(c));
  const [meta, ...cols] = ((await p.exec()) as unknown[]).map(asObject);
  if (!meta || !meta.seededAt) return null;
  const base: Baseline = { json: new Map(), order: new Map(), seededAt: String(meta.seededAt) };
  const data = { version: 2, seededAt: String(meta.seededAt) } as StoreData;
  COLLECTIONS.forEach((c, i) => {
    const rows = Object.values(cols[i] ?? {})
      .map(parse)
      .filter((w): w is Wrapped => !!w && !!w.r);
    rows.sort((a, b) => a.t - b.t);
    (data as unknown as Record<string, Rec[]>)[c] = rows.map((w) => w.r);
    for (const w of rows) {
      const k = `${c}\u0000${idOf(c, w.r)}`;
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
  for (const c of COLLECTIONS) {
    const rows = ((data as unknown as Record<string, Rec[]>)[c] ?? []) as Rec[];
    const seen = new Set<string>();
    const sets: Record<string, string> = {};
    rows.forEach((rec, i) => {
      const id = idOf(c, rec);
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
