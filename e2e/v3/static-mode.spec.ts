import { test, expect } from "../fixtures";

test("static mode: API down keeps localStorage demo", async ({ page }) => {
  await page.route("**/api/v3/health", (route) => route.abort());
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/app/dashboard.html");
  await page.waitForTimeout(800);
  expect(errors.filter((m) => /sahara-api|uncaught/i.test(m))).toHaveLength(0);
  const input = page.locator("[data-ask-form] input");
  await input.fill("How was his week?");
  await page.locator("[data-ask-form]").evaluate((f) => (f as HTMLFormElement).requestSubmit());
  await expect(page.locator(".ask-msg.me").last()).toContainText(/week/i);
});