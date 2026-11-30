import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parseSessionTokenEdge, SESSION_COOKIE } from "@/lib/auth/session-edge";

const PUBLIC_PREFIXES = ["/login", "/signup", "/mic-test", "/api/auth", "/api/health", "/api/tts", "/audio", "/_next", "/icon", "/favicon"];

function isPublic(pathname: string) {
  if (pathname === "/") return true;
  return PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = parseSessionTokenEdge(token);
  if (!session) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  if (!session.onboardingComplete && !pathname.startsWith("/onboarding") && !pathname.startsWith("/api/onboarding")) {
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

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};