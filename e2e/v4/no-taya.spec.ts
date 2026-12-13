import { test, expect } from "@playwright/test";

const PATHS = ["/index.html", "/programs.html", "/safety.html", "/calls/index.html", "/app/dashboard.html"];

test.describe("no Taya ji on key marketing surfaces", () => {
  for (const path of PATHS) {
    test(path, async ({ page }) => {
      await page.goto(path);
      const text = await page.locator("body").innerText();
      expect(text).not.toMatch(/Taya\s*ji/i);
    });
  }
});