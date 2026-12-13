import "server-only";
import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE } from "@/v4/contracts";
import { CSRF_COOKIE } from "@/v4/contracts";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { parseSessionToken } from "@/lib/auth/session";
import { parseAdminSession, touchAdminSession, adminSessionCookieOptions } from "./admin-auth";
import { csrfValid, sameOriginOk } from "./csrf";
import { apiError } from "./errors";
import { requestIp } from "@/lib/server/ratelimit";
import { rateLimitRequest } from "@/lib/server/ratelimit";

export async function requireAdminSession(request: Request): Promise<
  | { ok: true; session: ReturnType<typeof parseAdminSession> & object }
  | { ok: false; response: Response }
> {
  const limited = await rateLimitRequest(request, "default-ip-min", requestIp(request));
  if (limited) return { ok: false, response: limited };

  const jar = await cookies();
  const token = jar.get(ADMIN_SESSION_COOKIE)?.value;
  const session = parseAdminSession(token);
  if (!session) {
    const userTok = jar.get(SESSION_COOKIE)?.value;
    const user = parseSessionToken(userTok);
    if (user && (user.role === "family" || user.role === "clinician")) {
      return { ok: false, response: apiError("forbidden", "Admin role required", 403) };
    }
    return { ok: false, response: apiError("unauthorized", "Admin session required", 401) };
  }

  const touched = touchAdminSession(token);
  if (touched) {
    jar.set({ ...adminSessionCookieOptions(), value: touched.token });
  }
  return { ok: true, session };
}

export async function requireAdminMutation(request: Request): Promise<
  | { ok: true }
  | { ok: false; response: Response }
> {
  const base = await requireAdminSession(request);
  if (!base.ok) return base;
  if (!sameOriginOk(request)) {
    return { ok: false, response: apiError("csrf", "Origin check failed", 403) };
  }
  const jar = await cookies();
  const csrfCookie = jar.get(CSRF_COOKIE)?.value;
  if (!csrfValid(request, csrfCookie)) {
    return { ok: false, response: apiError("csrf", "CSRF token invalid", 403) };
  }
  return { ok: true };
}

export function phoneAllowed(e164: string, allowed: string[]): boolean {
  if (allowed.length === 0) return process.env.SAHARA_MODE !== "live";
  return allowed.includes(e164);
}