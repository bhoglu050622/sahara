import type { UserRole } from "@/lib/types";
import { SESSION_COOKIE } from "./constants";

export interface EdgeSessionPayload {
  userId: string;
  role: UserRole;
  onboardingComplete: boolean;
  exp: number;
}

/** Edge-safe session decode (sandbox). Signature verified on API routes only. */
export function parseSessionTokenEdge(token: string | undefined): EdgeSessionPayload | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  try {
    const body = token.slice(0, dot);
    const b64 = body.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(b64);
    const payload = JSON.parse(json) as EdgeSessionPayload;
    if (!payload.userId || !payload.role || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export { SESSION_COOKIE };