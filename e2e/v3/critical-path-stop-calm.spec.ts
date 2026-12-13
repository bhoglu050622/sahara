import { test, expect } from "../fixtures";
import { advanceDemoClock, demoSession, waitForSahara } from "./helpers";

test.describe("critical path stop and calm", () => {
  test("9 stops quickly, calm ok after demo clock", async ({ page, request }) => {
    await demoSession(request, true);
    await page.goto("/app/live.html?stage=1");
    await waitForSahara(page);
    await page.waitForFunction(() => !!(window as unknown as { __saharaSim?: unknown }).__saharaSim);
    const t0 = Date.now();
    await page.evaluate(() => {
      (window as unknown as { __saharaSim: { applyLiveEvent: (e: object) => void } }).__saharaSim.applyLiveEvent({
        kind: "stop.keypad",
        data: {},
      });
    });
    await expect(page.locator(".c-cap__n")).toContainText(/रुक|stop|Theek|ठीक/i, { timeout: 1000 });
    const stopMs = Date.now() - t0;
    expect(stopMs).toBeLessThan(1500);
    await advanceDemoClock(request, 30_000);
    await page.evaluate(() => {
      (window as unknown as { __saharaSim: { applyLiveEvent: (e: object) => void } }).__saharaSim.applyLiveEvent({
        kind: "calm.started",
        data: {},
      });
      (window as unknown as { __saharaSim: { applyLiveEvent: (e: object) => void } }).__saharaSim.applyLiveEvent({
        kind: "calm.result",
        data: { result: "fine", digit: "1" },
      });
    });
    await expect(page.locator(".c-feed .c-msg.is-ok")).toContainText(/fine|ठीक|calm/i);
  });

  test("calm not ok shows urgent tone", async ({ page, request }) => {
    await demoSession(request, true);
    await page.goto("/app/live.html?stage=1");
    await waitForSahara(page);
    await page.waitForFunction(() => !!(window as unknown as { __saharaSim?: unknown }).__saharaSim);
    await page.evaluate(() => {
      (window as unknown as { __saharaSim: { applyLiveEvent: (e: object) => void } }).__saharaSim.applyLiveEvent({
        kind: "calm.result",
        data: { result: "not_fine", digit: "2" },
      });
    });
    await expect(page.locator(".c-feed .c-msg.is-stop")).toBeVisible();
  });
});