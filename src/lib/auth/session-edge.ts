import type { UserRole } from "@/lib/types";
import { DEFAULT_SESSION_SECRET, SESSION_COOKIE } from "./constants";

export interface EdgeSessionPayload {
  userId: string;
  role: UserRole;
  onboardingComplete: boolean;
  exp: number;
}

export function sessionSecretForEdge(): string {
  const fromEnv = process.env.SAHARA_SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;
  return DEFAULT_SESSION_SECRET;
}

function parsePayloadBody(token: string): { body: string; sig: string } | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  return { body: token.slice(0, dot), sig: token.slice(dot + 1) };
}

function decodePayload(body: string): EdgeSessionPayload | null {
  try {
    const b64 = body.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "="));
    const payload = JSON.parse(json) as EdgeSessionPayload;
    if (!payload.userId || !payload.role || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Decode only — do not trust until {@link verifySessionTokenEdge} succeeds. */
export function parseSessionTokenEdge(token: string | undefined): EdgeSessionPayload | null {
  if (!token) return null;
  const parts = parsePayloadBody(token);
  if (!parts) return null;
  return decodePayload(parts.body);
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

/** Edge-safe HMAC verification before trusting the session cookie in middleware. */
export async function verifySessionTokenEdge(token: string | undefined): Promise<EdgeSessionPayload | null> {
  if (!token) return null;
  const parts = parsePayloadBody(token);
  if (!parts) return null;
  const expected = await hmacSha256Base64Url(sessionSecretForEdge(), parts.body);
  if (!timingSafeEqualStr(parts.sig, expected)) return null;
  return decodePayload(parts.body);
}

export { SESSION_COOKIE };