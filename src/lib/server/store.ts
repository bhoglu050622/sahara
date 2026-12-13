import fs from "node:fs";
import path from "node:path";
import type { StoreData } from "@/lib/types";
import { DEMO_ELDER_PHONE, LEGACY_DEMO_ELDER_PHONE } from "@/lib/auth/constants";
import { buildSeedData, DEMO_IDS } from "./seed";
import { migrateStore } from "./migrate";
import { emptyBaseline, loadRemote, pushChanges, remoteEnabled, trySeedLock, type Baseline } from "./remote-store";
import { getSandboxId, runWithStoreContext, SBX_COOKIE } from "./store-context";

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
  const sbx = getSandboxId();
  if (sbx) return path.join(dataDir(), "sandboxes", sbx, "sahara.json");
  return path.join(dataDir(), "sahara.json");
}

interface Slot {
  store?: StoreData;
  base?: Baseline;
  dirty?: boolean;
  writable?: boolean;
}

const globalStore = globalThis as unknown as {
  __saharaSlots?: Map<string, Slot>;
};

function slotKey(): string {
  return getSandboxId() ?? "__canonical__";
}

function slot(): Slot {
  const map = (globalStore.__saharaSlots ??= new Map());
  let s = map.get(slotKey());
  if (!s) {
    s = {};
    map.set(slotKey(), s);
  }
  return s;
}

function isValid(data: unknown): data is StoreData {
  const d = data as StoreData;
  return (
    !!d &&
    (d.version === 2 || d.version === 3) &&
    Array.isArray(d.elders) &&
    d.elders.length > 0 &&
    Array.isArray(d.users) &&
    Array.isArray(d.sessions)
  );
}

function persist(data: StoreData) {
  const s = slot();
  if (remoteEnabled()) s.dirty = true;
  try {
    fs.mkdirSync(path.dirname(dataFile()), { recursive: true });
    const file = dataFile();
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, file);
    s.writable = true;
  } catch (err) {
    s.writable = false;
    console.warn(`[sahara] could not write ${dataFile()}:`, (err as Error).message);
  }
}

/**
 * Old stores (disk, Redis) still hold the previous seeded Papa ji number. Rewrite it in place for the
 * demo elder + demo elder user only, and skip the user if another account already owns the new number.
 */
export function migrateLegacyDemoPhone(data: StoreData): boolean {
  let changed = false;
  for (const e of data.elders ?? []) {
    if (e.id === DEMO_IDS.elder && e.phone === LEGACY_DEMO_ELDER_PHONE) {
      e.phone = DEMO_ELDER_PHONE;
      changed = true;
    }
  }
  for (const u of data.users ?? []) {
    if (u.id === DEMO_IDS.elderUser && u.phone === LEGACY_DEMO_ELDER_PHONE) {
      const taken = data.users.some((x) => x.id !== u.id && x.phone === DEMO_ELDER_PHONE);
      if (!taken) {
        u.phone = DEMO_ELDER_PHONE;
        changed = true;
      }
    }
  }
  return changed;
}

export function readStore(): StoreData {
  const s = slot();
  if (s.store) return s.store;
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
  if (migrateLegacyDemoPhone(data)) persist(data);
  s.store = data;
  return data;
}

export function replaceStore(data: StoreData): StoreData {
  const s = slot();
  if (!data.events) data.events = [];
  s.store = data;
  if (remoteEnabled()) s.dirty = true;
  persist(data);
  return data;
}

export function updateStore<T>(fn: (data: StoreData) => T): T {
  const data = readStore();
  const result = fn(data);
  persist(data);
  return result;
}

/**
 * Restores the demo elder's history in the **canonical** namespace only.
 * Visitor sandbox clones are untouched.
 */
export function resetStore(): StoreData {
  return runWithStoreContext({}, () => {
    const data = buildSeedData();
    const prev = slot().store;
    if (prev && slotKey() === "__canonical__") {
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
    return replaceStore(data);
  });
}

/** Wipes and rebuilds the active namespace (canonical when called from reseed script). */
export function reseedActiveStore(now: Date = new Date()): StoreData {
  const map = globalStore.__saharaSlots;
  if (map) map.delete(slotKey());
  try {
    fs.rmSync(path.dirname(dataFile()), { recursive: true, force: true });
  } catch {
  }
  const s = slot();
  s.base = emptyBaseline();
  s.dirty = true;
  return replaceStore(buildSeedData(now));
}

export function storageInfo() {
  readStore();
  const s = slot();
  return {
    file: dataFile(),
    writable: s.writable !== false,
    shared: remoteEnabled() ? "redis" : "none",
    sandboxId: getSandboxId() ?? null,
  };
}

export function clearStoreSlotsForTests() {
  globalStore.__saharaSlots?.clear();
}

// ---- shared store (Upstash / Vercel KV), only when its env vars are set ----

/** Read-through: refresh this instance's copy from Redis (after pushing any pending changes). */
export async function syncStore(): Promise<void> {
  if (!remoteEnabled()) return;
  const s = slot();
  try {
    if (s.dirty) await flushStore();
    let loaded = await loadRemote();
    if (!loaded) {
      if (await trySeedLock()) {
        const seed = buildSeedData();
        seed.events = seed.events ?? [];
        const base = emptyBaseline();
        s.base = base;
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
    for (const k of ["elders", "users", "familyLinks", "invites", "sessions", "messages", "alerts", "events", "consents"] as const) {
      if (!Array.isArray(loaded.data[k])) (loaded.data as unknown as Record<string, unknown[]>)[k] = [];
    }
    s.store = loaded.data;
    s.base = loaded.base;
    s.dirty = migrateLegacyDemoPhone(loaded.data);
  } catch (err) {
    console.warn("[sahara] shared store read failed:", (err as Error).message);
  }
}

/** Write-through: push the records this instance changed since the last sync. */
export async function flushStore(): Promise<void> {
  if (!remoteEnabled()) return;
  const s = slot();
  if (!s.dirty || !s.base || !s.store) return;
  s.dirty = false;
  try {
    await pushChanges(s.store, s.base);
  } catch (err) {
    s.dirty = true;
    console.warn("[sahara] shared store write failed:", (err as Error).message);
  }
}

async function resolveSandboxId(): Promise<string | undefined> {
  const active = getSandboxId();
  if (active) return active;
  try {
    const { cookies } = await import("next/headers");
    const jar = await cookies();
    return jar.get(SBX_COOKIE)?.value;
  } catch {
    return undefined;
  }
}

/** Wraps a route handler: sync from Redis before it runs, push its changes before responding. */
export function withStore<A extends unknown[], R>(handler: (...args: A) => R | Promise<R>) {
  return async (...args: A): Promise<R> => {
    const sandboxId = await resolveSandboxId();
    return runWithStoreContext({ sandboxId }, async () => {
      await syncStore();
      try {
        return await handler(...args);
      } finally {
        await flushStore();
      }
    });
  };
}

export function sharedStoreEnabled() {
  return remoteEnabled();
}