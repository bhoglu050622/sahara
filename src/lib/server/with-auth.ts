import { cookies } from "next/headers";
import { parseSessionToken, type SessionPayload } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { currentUser } from "@/lib/auth/server-user";
import { elderForUser, linkedEldersForFamily } from "@/lib/server/elders";
import { readStore, withStore } from "@/lib/server/store";
import type { Elder, User, UserRole } from "@/lib/types";
import { adminAuthorized } from "@/lib/server/admin";
import { getSaharaEnv } from "@/lib/env";
import { rateLimitRequest, requestIp } from "@/lib/server/ratelimit";

export type AuthContext = {
  user: User;
  session: SessionPayload;
  elder: Elder | null;
  elderIds: string[];
};

export type WithAuthOptions = {
  role?: UserRole | UserRole[];
  elderScope?: boolean;
  rateLimit?: "default" | "none";
};

type AuthedHandler = (request: Request, auth: AuthContext, ...rest: unknown[]) => Promise<Response>;

async function buildAuthContext(session: SessionPayload): Promise<AuthContext | null> {
  const user = await currentUser();
  if (!user || user.id !== session.userId) return null;
  const data = readStore();
  const elder = elderForUser(data, user) ?? null;
  const elderIds =
    user.role === "family"
      ? linkedEldersForFamily(data, user.id).map((e) => e.id)
      : elder
        ? [elder.id]
        : [];
  return { user, session, elder, elderIds };
}

export async function requireAuth(request: Request, opts: WithAuthOptions = {}): Promise<AuthContext | Response> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const session = parseSessionToken(token);
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  if (opts.rateLimit !== "none") {
    const limited = await rateLimitRequest(request, "default-ip-min", requestIp(request));
    if (limited) return limited;
  }

  const ctx = await buildAuthContext(session);
  if (!ctx) return Response.json({ error: "Unauthorized" }, { status: 401 });

  if (opts.role) {
    const roles = Array.isArray(opts.role) ? opts.role : [opts.role];
    if (!roles.includes(ctx.user.role)) return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  if (opts.elderScope && ctx.elderIds.length === 0) {
    return Response.json({ error: "No linked elder" }, { status: 404 });
  }

  return ctx;
}

export function withAuth(
  handler: AuthedHandler,
  opts: WithAuthOptions = {},
): (request: Request, ...rest: unknown[]) => Promise<Response> {
  const wrapped = async (request: Request, ...rest: unknown[]): Promise<Response> => {
    const auth = await requireAuth(request, opts);
    if (auth instanceof Response) return auth;
    return handler(request, auth, ...rest);
  };
  return withStore(wrapped) as (request: Request, ...rest: unknown[]) => Promise<Response>;
}

export function withAdmin(
  handler: (request: Request, ...rest: unknown[]) => Promise<Response>,
  opts: { liveDisabled?: boolean } = {},
): (request: Request, ...rest: unknown[]) => Promise<Response> {
  const wrapped = async (request: Request, ...rest: unknown[]): Promise<Response> => {
    if (opts.liveDisabled && getSaharaEnv().mode === "live") {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    if (!adminAuthorized(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
    return handler(request, ...rest);
  };
  return withStore(wrapped) as (request: Request, ...rest: unknown[]) => Promise<Response>;
}