import { ADMIN_SESSION_COOKIE } from "@/v4/contracts";

export interface EdgeAdminSessionPayload {
  role: "admin";
  issuedAt: number;
  absoluteExp: number;
  idleExp: number;
}

const DEV_ADMIN_SESSION_SECRET = "sahara-v4-dev-admin-session-secret";

export function adminSessionSecretForEdge(): string {
  const fromEnv = process.env.ADMIN_SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV === "production") return "";
  return DEV_ADMIN_SESSION_SECRET;
}

export { ADMIN_SESSION_COOKIE };

function parsePayloadBody(token: string): { body: string; sig: string } | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  return { body: token.slice(0, dot), sig: token.slice(dot + 1) };
}

function decodeAdminPayload(body: string): EdgeAdminSessionPayload | null {
  try {
    const b64 = body.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "="));
    const payload = JSON.parse(json) as EdgeAdminSessionPayload;
    const now = Date.now();
    if (payload.role !== "admin" || payload.absoluteExp < now || payload.idleExp < now) return null;
    return payload;
  } catch {
    return null;
  }
}

async function hmacSha256Base64Url(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  const bytes = new Uint8Array(sig);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Edge-safe HMAC verification for the sahara_admin cookie (matches src/v4/server/admin-auth.ts). */
export async function verifyAdminSessionEdge(
  token: string | undefined,
): Promise<EdgeAdminSessionPayload | null> {
  const secret = adminSessionSecretForEdge();
  if (!token || !secret) return null;
  const parts = parsePayloadBody(token);
  if (!parts) return null;
  const expected = await hmacSha256Base64Url(secret, parts.body);
  if (!timingSafeEqualStr(parts.sig, expected)) return null;
  return decodeAdminPayload(parts.body);
}