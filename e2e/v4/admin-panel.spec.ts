import { test, expect } from "@playwright/test";

test.describe("v4 admin Key & Control Panel", () => {
  test("login gate renders without exposing secrets", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: /Key.*Control/i })).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    const html = await page.content();
    expect(html).not.toMatch(/ADMIN_MASTER_KEY|sk-|apiKey/i);
  });
});