import { createHmac, timingSafeEqual } from "node:crypto";
import { DEMO_IDS } from "@/lib/auth/constants";
import { ensureFamilyLink } from "@/lib/server/elders";
import { readStore, updateStore } from "@/lib/server/store";
import type { Elder, StoreData, User } from "@/lib/types";

/**
 * On Vercel every serverless instance has its own /tmp store, so a user created on one instance
 * is unknown to the next. The signed session cookie therefore carries a small snapshot of the
 * account (user row, own elder profile, linked elders and their family codes), and any instance
 * that does not know the user rebuilds those rows from it ("upsert on read").
 */
export interface AccountSnapshot {
  user: User;
  /** The elder profile owned by an elder user. */
  elder?: Elder;
  inviteCode?: string;
  /** Elders a family user is linked to. */
  linked?: { elder: Elder; inviteCode?: string; elderUserId?: string }[];
}

const SECRET = process.env.SAHARA_SESSION_SECRET || "sahara-demo-session-secret-do-not-use-in-production";
const DEMO_CODE = "482916";
const DEMO_USER_IDS = new Set<string>([DEMO_IDS.elderUser, DEMO_IDS.familyUser]);

/** Same elder id → same 6-digit family code on every instance. */
export function inviteCodeFor(elderId: string): string {
  for (let salt = 0; ; salt++) {
    const h = createHmac("sha256", SECRET).update(`invite:${elderId}:${salt}`).digest();
    const code = String(100000 + (h.readUInt32BE(0) % 900000));
    if (code !== DEMO_CODE) return code;
  }
}

export function isDemoUser(userId: string) {
  return DEMO_USER_IDS.has(userId);
}

export function snapshotFor(data: StoreData, userId: string): AccountSnapshot | undefined {
  const user = data.users.find((u) => u.id === userId);
  if (!user || isDemoUser(user.id)) return undefined;
  const snap: AccountSnapshot = { user: { ...user } };
  if (user.role === "elder" && user.elderId) {
    const elder = data.elders.find((e) => e.id === user.elderId);
    if (elder) {
      snap.elder = elder;
      snap.inviteCode = data.invites.find((i) => i.elderId === elder.id)?.code;
    }
  }
  if (user.role === "family") {
    const links = (data.familyLinks ?? []).filter((l) => l.familyUserId === user.id);
    snap.linked = links
      .map((l) => {
        const elder = data.elders.find((e) => e.id === l.elderId);
        if (!elder) return null;
        const inv = data.invites.find((i) => i.elderId === elder.id);
        return { elder, inviteCode: inv?.code, elderUserId: inv?.elderUserId };
      })
      .filter((x): x is NonNullable<typeof x> => !!x);
  }
  return snap;
}

function missing(data: StoreData, snap: AccountSnapshot): boolean {
  const u = data.users.find((x) => x.id === snap.user.id);
  if (!u) return true;
  if (snap.user.onboardingComplete && !u.onboardingComplete) return true;
  if (snap.user.elderId && u.elderId !== snap.user.elderId) return true;
  if (snap.elder && !data.elders.some((e) => e.id === snap.elder!.id)) return true;
  if (snap.elder && snap.inviteCode && !data.invites.some((i) => i.elderId === snap.elder!.id)) return true;
  for (const l of snap.linked ?? []) {
    if (!data.elders.some((e) => e.id === l.elder.id)) return true;
    if (!(data.familyLinks ?? []).some((f) => f.familyUserId === snap.user.id && f.elderId === l.elder.id)) return true;
  }
  return false;
}

function addInvite(data: StoreData, elderId: string, code: string | undefined, elderUserId: string) {
  if (!code || data.invites.some((i) => i.elderId === elderId)) return;
  if (data.invites.some((i) => i.code === code)) return;
  data.invites.push({
    code,
    elderId,
    elderUserId,
    createdAt: new Date().toISOString(),
  });
}

/** Upserts the snapshot's rows into this instance's store. Returns true when anything changed. */
export function hydrateSnapshot(snap: AccountSnapshot | undefined): boolean {
  if (!snap?.user?.id || isDemoUser(snap.user.id)) return false;
  if (!missing(readStore(), snap)) return false;
  updateStore((data) => {
    let u = data.users.find((x) => x.id === snap.user.id);
    if (!u) {
      // A stale row for the same phone (an older account on this instance) must not shadow this one.
      data.users = data.users.filter((x) => x.phone !== snap.user.phone || isDemoUser(x.id));
      u = { ...snap.user };
      data.users.push(u);
    } else {
      if (snap.user.onboardingComplete) u.onboardingComplete = true;
      if (snap.user.elderId) u.elderId = snap.user.elderId;
      if (snap.user.name) u.name = snap.user.name;
    }
    if (snap.elder && !data.elders.some((e) => e.id === snap.elder!.id)) data.elders.push({ ...snap.elder });
    if (snap.elder) addInvite(data, snap.elder.id, snap.inviteCode, u.id);
    for (const l of snap.linked ?? []) {
      if (!data.elders.some((e) => e.id === l.elder.id)) data.elders.push({ ...l.elder });
      ensureFamilyLink(data, { familyUserId: u.id, elderId: l.elder.id });
      addInvite(data, l.elder.id, l.inviteCode, l.elderUserId ?? "");
    }
  });
  return true;
}

// ---- signed list of accounts used in this browser (kept after logout) ----
function sign(body: string) {
  return createHmac("sha256", SECRET).update(body).digest("base64url");
}

export function encodeAccounts(list: AccountSnapshot[]): string {
  let items = list.slice(0, 3);
  for (;;) {
    const body = Buffer.from(JSON.stringify(items)).toString("base64url");
    // Browsers drop cookies above ~4 KB; keep the newest accounts that fit.
    if (body.length < 3300 || items.length <= 1) return `${body}.${sign(body)}`;
    items = items.slice(0, -1);
  }
}

export function decodeAccounts(token: string | undefined): AccountSnapshot[] {
  if (!token) return [];
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return [];
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = sign(body);
  try {
    if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return [];
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return Array.isArray(parsed) ? (parsed as AccountSnapshot[]) : [];
  } catch {
    return [];
  }
}

export function mergeAccounts(list: AccountSnapshot[], snap: AccountSnapshot | undefined): AccountSnapshot[] {
  if (!snap) return list;
  return [snap, ...list.filter((a) => a.user?.id !== snap.user.id && a.user?.phone !== snap.user.phone)];
}

/** An elder profile + code known to this browser (e.g. the elder signed up here a minute ago). */
export function findInviteInAccounts(list: AccountSnapshot[], code: string) {
  for (const a of list) {
    if (a.elder && a.inviteCode === code) return { elder: a.elder, elderUserId: a.user.id, snapshot: a };
    for (const l of a.linked ?? [])
      if (l.inviteCode === code)
        return {
          elder: l.elder,
          elderUserId: l.elderUserId ?? "",
          snapshot: undefined,
        };
  }
  return null;
}
