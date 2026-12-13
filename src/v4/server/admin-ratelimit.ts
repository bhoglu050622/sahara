type LockEntry = { failures: number; windowStart: number; lockedUntil: number; backoffMin: number };

const g = globalThis as unknown as { __saharaAdminLock?: Map<string, LockEntry> };
const locks: Map<string, LockEntry> = (g.__saharaAdminLock ??= new Map());

const WINDOW_MS = 15 * 60_000;
const MAX_FAILURES = 5;

function key(ip: string, account: string): string {
  return `${ip}|${account}`;
}

export function adminLoginAllowed(ip: string, account: string): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const k = key(ip, account);
  const e = locks.get(k);
  if (!e) return { ok: true };
  if (now < e.lockedUntil) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((e.lockedUntil - now) / 1000)) };
  }
  if (now - e.windowStart > WINDOW_MS) {
    locks.delete(k);
    return { ok: true };
  }
  return { ok: true };
}

export function recordAdminLoginFailure(ip: string, account: string): void {
  const now = Date.now();
  const k = key(ip, account);
  let e = locks.get(k);
  if (!e || now - e.windowStart > WINDOW_MS) {
    e = { failures: 0, windowStart: now, lockedUntil: 0, backoffMin: 1 };
  }
  e.failures += 1;
  if (e.failures >= MAX_FAILURES) {
    e.lockedUntil = now + e.backoffMin * 60_000;
    e.backoffMin = Math.min(e.backoffMin * 2, 60);
    e.failures = 0;
    e.windowStart = now;
  }
  locks.set(k, e);
}

export function clearAdminLoginFailures(ip: string, account: string): void {
  locks.delete(key(ip, account));
}

export function resetAdminLocksForTests(): void {
  locks.clear();
}