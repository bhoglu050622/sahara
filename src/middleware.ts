import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionEdge } from "@/lib/auth/admin-session-edge";
import { SESSION_COOKIE, verifySessionTokenEdge } from "@/lib/auth/session-edge";

// Unmatched public URLs must reach the App Router's not-found boundary.
// /admin serves its own sign-in screen; gateAdminApi handles its data separately.
const PRIVATE_PAGES = ["/family", "/elder", "/onboarding", "/call", "/dashboard", "/whatsapp", "/setup"];
const PUBLIC_API_PREFIXES = [
  "/api/auth",
  "/api/health",
  "/api/tts",
  "/api/webhooks",
  "/api/v3/demo/session",
  "/api/v3/health",
  "/api/v3/features",
  "/api/v3/telephony",
  "/api/v4/mode",
  "/api/v4/health",
  "/api/v4/stream",
  "/api/v4/events",
  "/api/v4/video/session",
  "/api/v4/sandbox",
  "/api/v4/livekit",
  "/api/v4/reports",
  "/api/v4/whatsapp",
  "/api/v4/reps",
  "/api/v4/safety",
  "/api/v4/live",
  "/api/v4/coach",
  "/api/v4/tts",
];

function isPublic(pathname: string) {
  const matches = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
  return matches("/api") ? PUBLIC_API_PREFIXES.some(matches) : !PRIVATE_PAGES.some(matches);
}

function unauthorizedApi() {
  return NextResponse.json({ error: { code: "unauthorized", message: "Unauthorized" } }, { status: 401 });
}

function forbiddenApi() {
  return NextResponse.json({ error: { code: "forbidden", message: "Forbidden" } }, { status: 403 });
}

function isAdminApiPath(pathname: string): boolean {
  return pathname === "/api/admin" || pathname.startsWith("/api/admin/");
}

function isAdminApiPublic(pathname: string, method: string): boolean {
  if (pathname === "/api/admin/login" && method === "POST") return true;
  if (pathname === "/api/admin/session" && method === "GET") return true;
  return false;
}

async function gateAdminApi(request: NextRequest, pathname: string): Promise<NextResponse | null> {
  if (!isAdminApiPath(pathname)) return null;
  if (isAdminApiPublic(pathname, request.method)) {
    return withPathname(request, pathname, NextResponse.next());
  }

  const adminTok = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (await verifyAdminSessionEdge(adminTok)) {
    return withPathname(request, pathname, NextResponse.next());
  }

  const userTok = request.cookies.get(SESSION_COOKIE)?.value;
  const userSession = await verifySessionTokenEdge(userTok);
  if (userSession && (userSession.role === "family" || userSession.role === "clinician")) {
    return forbiddenApi();
  }
  return unauthorizedApi();
}

function withPathname(request: NextRequest, pathname: string, response: NextResponse) {
  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);
  const next = NextResponse.next({ request: { headers } });
  response.headers.forEach((value, key) => next.headers.set(key, value));
  return next;
}

/** Server-to-server calls from the voice gateway carry the admin token instead of a session cookie. */
const ADMIN_TOKEN_PREFIXES = ["/api/internal", "/api/metrics", "/api/v3/internal"];

function hasAdminToken(request: NextRequest, pathname: string): boolean {
  if (!ADMIN_TOKEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return false;
  const expected = process.env.SAHARA_ADMIN_TOKEN?.trim();
  if (!expected) return false;
  const auth = request.headers.get("authorization");
  return request.headers.get("x-sahara-admin-token") === expected || auth === `Bearer ${expected}`;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const adminGate = await gateAdminApi(request, pathname);
  if (adminGate) return adminGate;
  if (isPublic(pathname)) return withPathname(request, pathname, NextResponse.next());
  if (hasAdminToken(request, pathname)) return withPathname(request, pathname, NextResponse.next());

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionTokenEdge(token);
  if (!session) {
    if (pathname.startsWith("/api/")) return unauthorizedApi();
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  if (!session.onboardingComplete && !pathname.startsWith("/onboarding") && !pathname.startsWith("/api/onboarding")) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Onboarding required" }, { status: 403 });
    return NextResponse.redirect(new URL("/onboarding", request.url));
  }

  const legacy: Record<string, string> = {
    "/call": session.role === "elder" ? "/elder/session" : "/family",
    "/dashboard": "/family",
    "/whatsapp": "/family/whatsapp",
    "/setup": session.role === "elder" ? "/elder/profile" : "/family/settings",
  };
  if (legacy[pathname]) return NextResponse.redirect(new URL(legacy[pathname], request.url));

  if (session.onboardingComplete) {
    if (session.role === "elder" && pathname.startsWith("/family")) {
      return NextResponse.redirect(new URL("/elder", request.url));
    }
    if (session.role === "family" && pathname.startsWith("/elder")) {
      return NextResponse.redirect(new URL("/family", request.url));
    }
    if (pathname === "/onboarding") {
      return NextResponse.redirect(new URL(session.role === "elder" ? "/elder" : "/family", request.url));
    }
  }

  return withPathname(request, pathname, NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|mp4|webm|mp3|wav|ogg|woff2?)$).*)"],
};