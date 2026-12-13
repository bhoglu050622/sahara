import { test, expect } from "../fixtures";
import { demoSession, waitForSahara } from "./helpers";

test.describe("setup to dashboard @mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("stage session and dashboard bridge", async ({ page, request }) => {
    await demoSession(request, true);
    await page.goto("/app/dashboard.html?stage=1");
    await waitForSahara(page);
    await expect(page.locator("html[data-sahara-api=live]")).toBeVisible();
    const elder = await page.evaluate(() => (window as unknown as { Sahara: { elderId: string } }).Sahara.elderId);
    expect(elder).toBeTruthy();
    await expect(page.locator(".d-head .a-h1")).toBeVisible();
  });
});