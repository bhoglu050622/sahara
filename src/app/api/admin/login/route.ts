import { cookies } from "next/headers";
import {
  adminSessionCookieOptions,
  createAdminSessionToken,
  passwordHashFromEnv,
  verifyScryptPassword,
  verifyTotp,
} from "@/v4/server/admin-auth";
import { adminLoginAllowed, clearAdminLoginFailures, recordAdminLoginFailure } from "@/v4/server/admin-ratelimit";
import { csrfCookieOptions, newCsrfToken } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { adminLoginBody } from "@/v4/server/schemas";
import { requestIp } from "@/lib/server/ratelimit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("bad_body", "Invalid JSON", 400);
  }
  const parsed = adminLoginBody.safeParse(body);
  if (!parsed.success) return apiError("validation", "Invalid login payload", 400);

  const ip = requestIp(request);
  const account = "admin";
  const lock = adminLoginAllowed(ip, account);
  if (!lock.ok) return apiError("locked", "Too many failed attempts", 429);

  const hash = passwordHashFromEnv();
  if (!hash) return apiError("misconfigured", "Admin password not configured", 503);

  if (!verifyScryptPassword(parsed.data.password, hash)) {
    recordAdminLoginFailure(ip, account);
    return apiError("unauthorized", "Invalid credentials", 401);
  }

  if (!verifyTotp(parsed.data.totp ?? "", process.env.ADMIN_TOTP_SECRET)) {
    recordAdminLoginFailure(ip, account);
    return apiError("unauthorized", "Invalid TOTP", 401);
  }

  clearAdminLoginFailures(ip, account);
  const token = createAdminSessionToken();
  const csrfToken = newCsrfToken();
  const jar = await cookies();
  jar.set({ ...adminSessionCookieOptions(), value: token });
  jar.set({ ...csrfCookieOptions(8 * 3600), value: csrfToken });

  return Response.json(
    { ok: true, csrfToken },
    { headers: { "Cache-Control": "no-store" } },
  );
}