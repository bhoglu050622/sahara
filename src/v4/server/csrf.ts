import { randomBytes, timingSafeEqual } from "node:crypto";
import { CSRF_COOKIE, CSRF_HEADER } from "@/v4/contracts";

export function newCsrfToken(): string {
  return randomBytes(24).toString("base64url");
}

export function csrfCookieOptions(maxAgeSec: number) {
  return {
    name: CSRF_COOKIE,
    httpOnly: false,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production" && process.env.SAHARA_COOKIE_SECURE !== "0",
    path: "/",
    maxAge: maxAgeSec,
  };
}

export function readCsrfFromRequest(request: Request): string | null {
  const header = request.headers.get(CSRF_HEADER);
  if (header) return header;
  return null;
}

export function csrfValid(request: Request, cookieToken: string | undefined): boolean {
  const header = readCsrfFromRequest(request);
  if (!header || !cookieToken) return false;
  try {
    const a = Buffer.from(header);
    const b = Buffer.from(cookieToken);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function hostKey(host: string): string {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h === "127.0.0.1" || h === "::1" || h === "0:0:0:0:0:0:0:1") return "loopback";
  if (h.endsWith(".localhost")) return "loopback";
  return h;
}

function originsAlign(page: URL, reqUrl: URL): boolean {
  if (page.protocol !== reqUrl.protocol) return false;
  if (hostKey(page.hostname) === "loopback" && hostKey(reqUrl.hostname) === "loopback") {
    return page.port === reqUrl.port;
  }
  return page.host === reqUrl.host;
}

export function sameOriginOk(request: Request): boolean {
  const reqUrl = new URL(request.url);
  const origin = request.headers.get("origin");
  if (!origin) {
    if (request.method === "GET" || request.method === "HEAD") return true;
    const referer = request.headers.get("referer");
    if (!referer) return false;
    try {
      return originsAlign(new URL(referer), reqUrl);
    } catch {
      return false;
    }
  }
  try {
    return originsAlign(new URL(origin), reqUrl);
  } catch {
    return false;
  }
}