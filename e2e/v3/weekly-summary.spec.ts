import { test, expect } from "../fixtures";
import { demoSession, waitForSahara } from "./helpers";

test("weekly report uses API stats and summary text", async ({ page, request }) => {
  await demoSession(request, true);
  await page.route("**/api/v3/summaries/weekly*", async (route) => {
    await route.fulfill({
      json: {
        summary: {
          id: "weekly-e2e",
          elderId: "elder-1",
          weekStart: "2025-12-08",
          text: { en: "API week summary from calls.", hi: "कॉल से API सारांश।" },
          mode: "template",
        },
        audioAvailable: false,
        stats: { sessionsDone: 2, sessionDays: 5, minutesTotal: 17 },
      },
    });
  });
  await page.goto("/app/weekly-report.html?stage=1");
  await waitForSahara(page);
  await expect(page.locator("[data-bind='weekly.minutes']")).toHaveText("17");
  await expect(page.locator("[data-bind='weekly.summary-text']")).toContainText(/API week/i);
  await expect(page.locator("[data-bind='weekly.voice-source']")).toContainText(/browser/i);
});