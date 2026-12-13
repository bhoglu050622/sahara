import { test, expect } from "../fixtures";
import { skipUnlessFeatures } from "./p3-helpers";

test.describe("P3 features + guardrail badge", () => {
  test("features JSON shape", async ({ request }) => {
    const body = await skipUnlessFeatures(request);
    expect(body).toMatchObject({ ok: true, mode: expect.stringMatching(/demo|live/) });
    expect(Array.isArray(body.features)).toBe(true);
    const guard = body.features.find((f: { id: string }) => f.id === "safety-guardrail");
    expect(guard).toBeTruthy();
    expect(guard.status).toMatch(/live|demo|needs_key|off/);
  });

  test("calls simulator shows guardrail callout", async ({ page }) => {
    await page.goto("/calls/stop.html");
    await expect(page.locator("[data-guardrail]")).toBeVisible();
    await expect(page.locator(".ai-badge, [data-ai=guardrail]")).toBeVisible();
    await expect(page.locator("[data-guardrail-line]")).not.toBeEmpty();
  });
});