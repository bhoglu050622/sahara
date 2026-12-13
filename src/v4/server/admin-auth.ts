import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { ADMIN_SESSION_COOKIE } from "@/v4/contracts";

import { DEV_ADMIN_PASSWORD_HASH } from "./admin-password";
import { cookieSecure } from "@/lib/auth/cookie-secure";

export { DEV_ADMIN_PASSWORD, DEV_ADMIN_PASSWORD_HASH } from "./admin-password";

const IDLE_MS = 15 * 60_000;
const ABSOLUTE_MS = 8 * 60 * 60_000;

export interface AdminSessionPayload {
  role: "admin";
  issuedAt: number;
  absoluteExp: number;
  idleExp: number;
}

let warnedSessionSecret = false;

export function getAdminSessionSecret(): string {
  const s = process.env.ADMIN_SESSION_SECRET?.trim();
  if (s) return s;
  if (process.env.NODE_ENV === "production") return "";
  if (!warnedSessionSecret) {
    console.warn("[sahara-v4] ADMIN_SESSION_SECRET unset; using dev default. Set before production.");
    warnedSessionSecret = true;
  }
  return "sahara-v4-dev-admin-session-secret";
}

export function passwordHashFromEnv(): string | null {
  const h = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (h) {
    if (process.env.NODE_ENV === "production" && h === DEV_ADMIN_PASSWORD_HASH) return null;
    return h;
  }
  if (process.env.NODE_ENV === "production") return null;
  return DEV_ADMIN_PASSWORD_HASH;
}

export function verifyScryptPassword(password: string, encoded: string): boolean {
  const parts = encoded.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = Buffer.from(parts[4]!, "base64");
  const expected = Buffer.from(parts[5]!, "base64");
  const derived = scryptSync(password, salt, expected.length, { N, r, p });
  try {
    return expected.length === derived.length && timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

function base32Decode(input: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = input.replace(/=+$/g, "").replace(/\s/g, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function hotp(secret: Buffer, counter: number, digits = 6): string {
  const buf = Buffer.alloc(8);
  let c = counter;
  for (let i = 7; i >= 0; i--) {
    buf[i] = c & 0xff;
    c = Math.floor(c / 256);
  }
  const hmac = createHmac("sha1", secret).update(buf).digest();
  const offset = hmac[hmac.length - 1]! & 0x0f;
  const code =
    ((hmac[offset]! & 0x7f) << 24) |
    ((hmac[offset + 1]! & 0xff) << 16) |
    ((hmac[offset + 2]! & 0xff) << 8) |
    (hmac[offset + 3]! & 0xff);
  return String(code % 10 ** digits).padStart(digits, "0");
}

export function verifyTotp(token: string, secretB32: string | undefined, stepSec = 30, window = 1): boolean {
  if (!secretB32?.trim()) return true;
  const secret = base32Decode(secretB32.trim());
  if (!secret.length) return false;
  const counter = Math.floor(Date.now() / 1000 / stepSec);
  for (let w = -window; w <= window; w++) {
    if (hotp(secret, counter + w) === token.replace(/\s/g, "")) return true;
  }
  return false;
}

function signAdmin(payload: AdminSessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getAdminSessionSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verifyAdmin(token: string | undefined): AdminSessionPayload | null {
  if (!token || !getAdminSessionSecret()) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", getAdminSessionSecret()).update(body).digest("base64url");
  try {
    if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as AdminSessionPayload;
    const now = Date.now();
    if (payload.role !== "admin" || payload.absoluteExp < now || payload.idleExp < now) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createAdminSessionToken(): string {
  const now = Date.now();
  return signAdmin({
    role: "admin",
    issuedAt: now,
    absoluteExp: now + ABSOLUTE_MS,
    idleExp: now + IDLE_MS,
  });
}

export function touchAdminSession(token: string | undefined): { token: string; expiresAt: string } | null {
  const p = verifyAdmin(token);
  if (!p) return null;
  const now = Date.now();
  const next = signAdmin({ ...p, idleExp: now + IDLE_MS });
  return { token: next, expiresAt: new Date(p.absoluteExp).toISOString() };
}

export function parseAdminSession(token: string | undefined): AdminSessionPayload | null {
  return verifyAdmin(token);
}

export function adminSessionCookieOptions(maxAgeSec = ABSOLUTE_MS / 1000) {
  return {
    name: ADMIN_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "strict" as const,
    secure: cookieSecure(),
    path: "/",
    maxAge: maxAgeSec,
  };
}

export function newSessionId(): string {
  return randomBytes(16).toString("hex");
}