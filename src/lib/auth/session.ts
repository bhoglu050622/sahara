import { createHmac, timingSafeEqual } from "node:crypto";
import { cookieSecure } from "./cookie-secure";
import { DEFAULT_SESSION_SECRET, SESSION_COOKIE } from "./constants";

export { SESSION_COOKIE } from "./constants";

import type { UserRole } from "@/lib/types";
import type { AccountSnapshot } from "./account-snapshot";

export interface SessionPayload {
  userId: string;
  role: UserRole;
  onboardingComplete: boolean;
  exp: number;
  /** Account rows, so a serverless instance that never saw this user can rebuild them. */
  acct?: AccountSnapshot;
}

let warnedDemoSecret = false;

export function getSessionSecret(): string {
  const fromEnv = process.env.SAHARA_SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;
  if (process.env.SAHARA_MODE === "live") return DEFAULT_SESSION_SECRET;
  if (!warnedDemoSecret) {
    console.warn(
      "[sahara] SAHARA_SESSION_SECRET is unset; using the demo default. Set a 32+ character secret before SAHARA_MODE=live.",
    );
    warnedDemoSecret = true;
  }
  return DEFAULT_SESSION_SECRET;
}

function sign(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getSessionSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verify(token: string): SessionPayload | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", getSessionSecret()).update(body).digest("base64url");
  try {
    if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.userId || !payload.role || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createSessionToken(
  userId: string,
  role: UserRole,
  onboardingComplete: boolean,
  days = 14,
  acct?: AccountSnapshot,
): string {
  return sign({ userId, role, onboardingComplete, exp: Date.now() + days * 86_400_000, ...(acct ? { acct } : {}) });
}

export function parseSessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  return verify(token);
}

export function sessionCookieOptions(maxAgeSec = 14 * 86_400) {
  return {
    name: SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: cookieSecure(),
    path: "/",
    maxAge: maxAgeSec,
  };
}