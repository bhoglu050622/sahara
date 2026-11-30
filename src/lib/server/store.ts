import fs from "node:fs";
import path from "node:path";
import type { StoreData } from "@/lib/types";
import { buildSeedData, DEMO_IDS } from "./seed";
import { migrateStore } from "./migrate";
import { emptyBaseline, loadRemote, pushChanges, remoteEnabled, trySeedLock, type Baseline } from "./remote-store";

// Resolved on every call, not at import time, so DATA_DIR set after the module loads
// (tests, scripts) is respected instead of silently writing to ./data/sahara.json.
function dataDir(): string {
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  // Vercel's filesystem is read-only apart from /tmp (and /tmp is per instance), so the
  // demo store lives there and reseeds itself on every cold start.
  if (process.env.VERCEL) return path.join("/tmp", "sahara");
  return path.join(process.cwd(), "data");
}

function dataFile(): string {
  return path.join(dataDir(), "sahara.json");
}

const globalStore = globalThis as unknown as {
  __saharaStore?: StoreData;
  __saharaWritable?: boolean;
  /** What Redis held at the last sync, to work out this instance's changes. */
  __saharaBase?: Baseline;
  __saharaDirty?: boolean;
};

function isValid(data: unknown): data is StoreData {
  const d = data as StoreData;
  return !!d && d.version === 2 && Array.isArray(d.elders) && d.elders.length > 0 && Array.isArray(d.users) && Array.isArray(d.sessions);
}

function persist(data: StoreData) {
  if (remoteEnabled()) globalStore.__saharaDirty = true;
  try {
    fs.mkdirSync(dataDir(), { recursive: true });
    const file = dataFile();
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, file);
    globalStore.__saharaWritable = true;
  } catch (err) {
    // Keep serving from memory if the volume is read-only; the demo must not crash.
    globalStore.__saharaWritable = false;
    console.warn(`[sahara] could not write ${dataFile()}:`, (err as Error).message);
  }
}

export function readStore(): StoreData {
  if (globalStore.__saharaStore) return globalStore.__saharaStore;
  let data: StoreData | null = null;
  try {
    const parsed = JSON.parse(fs.readFileSync(dataFile(), "utf8"));
    if (isValid(parsed)) data = parsed;
    else {
      const migrated = migrateStore(parsed);
      if (migrated && isValid(migrated)) {
        data = migrated;
        persist(migrated);
      } else console.warn("[sahara] data file has an unexpected shape, reseeding demo data");
    }
  } catch {
    // First start: no file yet.
  }
  if (!data) {
    data = buildSeedData();
    persist(data);
  }
  if (!data.events) data.events = [];
  globalStore.__saharaStore = data;
  return data;
}

export function updateStore<T>(fn: (data: StoreData) => T): T {
  const data = readStore();
  const result = fn(data);
  persist(data);
  return result;
}

/**
 * Restores the demo elder's two weeks of history. Accounts that visitors created themselves
 * (and their elders, links, invites and sessions) are kept, so nobody is signed out.
 */
export function resetStore(): StoreData {
  const data = buildSeedData();
  const prev = globalStore.__saharaStore;
  if (prev) {
    const demoUserIds = new Set<string>([DEMO_IDS.elderUser, DEMO_IDS.familyUser]);
    const demoPhones = new Set(data.users.map((u) => u.phone));
    const keptUsers = (prev.users ?? []).filter((u) => !demoUserIds.has(u.id) && !demoPhones.has(u.phone));
    const keptUserIds = new Set(keptUsers.map((u) => u.id));
    const keptElders = (prev.elders ?? []).filter((e) => e.id !== DEMO_IDS.elder);
    const keptElderIds = new Set(keptElders.map((e) => e.id));
    data.users.push(...keptUsers);
    data.elders.push(...keptElders);
    data.familyLinks.push(
      ...(prev.familyLinks ?? []).filter(
        (l) => keptUserIds.has(l.familyUserId) && (keptElderIds.has(l.elderId) || l.elderId === DEMO_IDS.elder),
      ),
    );
    data.invites.push(...(prev.invites ?? []).filter((i) => keptElderIds.has(i.elderId)));
    data.sessions.push(...prev.sessions.filter((x) => keptElderIds.has(x.elderId)));
    data.messages.push(...(prev.messages ?? []).filter((m) => keptElderIds.has(m.elderId)));
    data.alerts.push(...(prev.alerts ?? []).filter((a) => keptElderIds.has(a.elderId)));
  }
  globalStore.__saharaStore = data;
  persist(data);
  return data;
}

export function storageInfo() {
  readStore();
  return { file: dataFile(), writable: globalStore.__saharaWritable !== false, shared: remoteEnabled() ? "redis" : "none" };
}

// ---- shared store (Upstash / Vercel KV), only when its env vars are set ----

/** Read-through: refresh this instance's copy from Redis (after pushing any pending changes). */
export async function syncStore(): Promise<void> {
  if (!remoteEnabled()) return;
  try {
    if (globalStore.__saharaDirty) await flushStore();
    let loaded = await loadRemote();
    if (!loaded) {
      if (await trySeedLock()) {
        const seed = buildSeedData();
        seed.events = seed.events ?? [];
        const base = emptyBaseline();
        await pushChanges(seed, base, { seed: true });
        loaded = { data: seed, base };
      } else {
        for (let i = 0; i < 10 && !loaded; i++) {
          await new Promise((r) => setTimeout(r, 300));
          loaded = await loadRemote();
        }
      }
    }
    if (!loaded) return;
    for (const k of ["elders", "users", "familyLinks", "invites", "sessions", "messages", "alerts", "events"] as const) {
      if (!Array.isArray(loaded.data[k])) (loaded.data as unknown as Record<string, unknown[]>)[k] = [];
    }
    globalStore.__saharaStore = loaded.data;
    globalStore.__saharaBase = loaded.base;
    globalStore.__saharaDirty = false;
  } catch (err) {
    // Redis unreachable: keep serving this instance's copy rather than failing the request.
    console.warn("[sahara] shared store read failed:", (err as Error).message);
  }
}

/** Write-through: push the records this instance changed since the last sync. */
export async function flushStore(): Promise<void> {
  if (!remoteEnabled() || !globalStore.__saharaDirty || !globalStore.__saharaBase || !globalStore.__saharaStore) return;
  globalStore.__saharaDirty = false;
  try {
    await pushChanges(globalStore.__saharaStore, globalStore.__saharaBase);
  } catch (err) {
    globalStore.__saharaDirty = true;
    console.warn("[sahara] shared store write failed:", (err as Error).message);
  }
}

/** Wraps a route handler: sync from Redis before it runs, push its changes before responding. */
export function withStore<A extends unknown[], R>(handler: (...args: A) => R | Promise<R>) {
  return async (...args: A): Promise<R> => {
    await syncStore();
    try {
      return await handler(...args);
    } finally {
      await flushStore();
    }
  };
}

export function sharedStoreEnabled() {
  return remoteEnabled();
}
