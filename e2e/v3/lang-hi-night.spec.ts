import { test, expect } from "../fixtures";
import { demoSession } from "./helpers";

test("hindi night theme on dashboard and live", async ({ page, request }) => {
  await demoSession(request, true);
  await page.addInitScript(() => {
    localStorage.setItem("sahara-lang", "hi");
    localStorage.setItem("sahara-theme", "night");
  });
  await page.goto("/app/dashboard.html?stage=1");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
  await page.goto("/app/live.html?stage=1");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
});