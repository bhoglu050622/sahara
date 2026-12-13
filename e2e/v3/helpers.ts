import type { APIRequestContext } from "@playwright/test";

export async function demoSession(request: APIRequestContext, stage = true) {
  const res = await request.post("/api/v3/demo/session", {
    data: { role: "family", stage },
  });
  if (!res.ok()) throw new Error(`demo session failed: ${res.status()}`);
  return res.json() as Promise<{ elderId: string }>;
}

export async function advanceDemoClock(request: APIRequestContext, ms: number) {
  const res = await request.post("/api/v3/demo/advance", { data: { ms } });
  if (!res.ok()) throw new Error(`demo advance failed: ${res.status()}`);
  return res.json();
}

export async function waitForSahara(page: import("@playwright/test").Page) {
  await page.waitForFunction(
    () =>
      document.documentElement.dataset.saharaApi === "live" ||
      !!(window as unknown as { Sahara?: { elderId?: string } }).Sahara?.elderId,
    undefined,
    { timeout: 60_000, polling: 250 }, // rAF polling can starve while P3 waveform loops run
  );
}