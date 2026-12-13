import { test, expect } from "./fixtures";
import { demoLogin, installSpeechStub } from "./helpers";

test("offline L2 local engine still loads call screen", async ({ page, context }) => {
  await installSpeechStub(page);
  await demoLogin(page, "elder");
  await page.goto("/elder/session?start=1");
  await page.getByRole("button", { name: /Accept call|कॉल उठाएँ/i }).click({ timeout: 15_000 }).catch(() => {});
  await expect(page.getByTestId("push-to-talk")).toBeVisible({ timeout: 20_000 });
  await context.setOffline(true);
  await expect(page.getByTestId("push-to-talk")).toBeVisible();
});