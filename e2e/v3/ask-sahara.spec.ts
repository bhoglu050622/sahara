import { test, expect } from "../fixtures";
import { demoSession, waitForSahara } from "./helpers";

test("Ask Sahara uses API bridge", async ({ page, request }) => {
  await demoSession(request, true);
  await page.route("**/api/v3/dictate", async (route) => {
    await route.fulfill({ json: { text: "stub dictate", mode: "stub" } });
  });
  await page.goto("/app/dashboard.html?stage=1");
  await waitForSahara(page);
  const input = page.locator("[data-ask-form] input");
  await input.fill("How was his week?");
  await page.locator("[data-ask-form]").evaluate((f) => (f as HTMLFormElement).requestSubmit());
  await expect(page.locator(".ask-msg.bot").last()).toContainText(/Sahara|stub|call|doctor|डॉक्टर/i);
});