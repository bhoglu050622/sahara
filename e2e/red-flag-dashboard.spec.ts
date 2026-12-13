import { test, expect } from "./fixtures";
import { demoLogin } from "./helpers";

test("offline safety probe flags chest pain on judge desk", async ({ page }) => {
  await page.goto("/demo");
  await page.getByTestId("judge-probe-text").fill("seene mein dard ho raha hai");
  await expect(page.getByTestId("judge-probe-result-plain")).toContainText(/stop|रोक|chest|सीने/i, { timeout: 10_000 });
});

test("family dashboard acknowledges urgent alert", async ({ page }) => {
  await demoLogin(page, "family");
  await page.goto("/family");
  const ackBtn = page.getByRole("button", { name: /Acknowledge|I've called|बात कर|स्वीकार/i }).first();
  await expect(ackBtn).toBeVisible({ timeout: 20_000 });
  await ackBtn.click();
  await expect(page.getByTestId("alert-ack-time").first()).toBeVisible({ timeout: 15_000 });
});