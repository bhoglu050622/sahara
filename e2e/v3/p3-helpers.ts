import { test } from "@playwright/test";

export const CALL_PAGES = [
  "/calls/index.html",
  "/calls/active.html",
  "/calls/stop.html",
  "/calls/calm-check.html",
  "/calls/first-call-done.html",
  "/calls/keypad-vs-smartphone.html",
  "/calls/physio.html",
  "/calls/red-flag.html",
  "/calls/rest-day.html",
];

const SILENT_STUB_PREFIXES = [
  "/clips/en-IN/",
  "/clips/common/",
  "/clips/hi-Latn/",
];

export function isSilentStubUrl(url: string) {
  return SILENT_STUB_PREFIXES.some((p) => url.includes(p));
}

export async function skipUnlessFeatures(request: import("@playwright/test").APIRequestContext) {
  const res = await request.get("/api/v3/features");
  if (!res.ok()) {
    test.skip(true, "GET /api/v3/features not deployed (U1) — status " + res.status());
  }
  return res.json();
}

export async function skipUnlessStream(request: import("@playwright/test").APIRequestContext) {
  const res = await request.get("/api/v3/stream?elderId=demo", { timeout: 5000 }).catch(() => null);
  if (!res || !res.ok()) {
    test.skip(true, "GET /api/v3/stream not available (U1)");
  }
}