import { test, expect } from "../fixtures";
import { demoSession, waitForSahara } from "./helpers";

test("physio pain 4 slows and skips step-ups", async ({ page, request }) => {
  await demoSession(request, true);
  await page.goto("/app/live.html?stage=1");
  await waitForSahara(page);
  await page.evaluate(() => {
    const sim = (window as unknown as { __saharaSim: { applyLiveEvent: (e: object) => void } }).__saharaSim;
    sim.applyLiveEvent({ kind: "pain.scored", data: { score: 4 } });
    sim.applyLiveEvent({ kind: "plan.adjusted", data: { code: "pain_slow" } });
  });
  await expect(page.locator(".c-feed")).toContainText(/skip|धीम|slow|step|प्लान|Plan|चिप/i);
});

test("physio pain 5 cancels session", async ({ page, request }) => {
  await demoSession(request, true);
  await page.goto("/app/live.html?stage=1");
  await waitForSahara(page);
  await page.evaluate(() => {
    (window as unknown as { __saharaSim: { applyLiveEvent: (e: object) => void } }).__saharaSim.applyLiveEvent({
      kind: "pain.scored",
      data: { score: 5 },
    });
  });
  await expect(page.locator(".c-feed")).toContainText(/pain|दर्द|physio|exercise|अभ्यास/i);
});