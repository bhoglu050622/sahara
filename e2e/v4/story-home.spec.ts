import { test, expect } from "@playwright/test";

test.describe("v4 home story", () => {
  test("renders Papa ji story, badges, and v4 media", async ({ page, request }) => {
    await page.goto("/index.html");
    await expect(page.locator("#hero-title")).toContainText(/Papa/i);
    await expect(page.locator(".ai-badge", { hasText: /Sarvam/ }).first()).toBeVisible();
    await expect(page.locator('[data-sahara-mode-pill]')).toBeVisible();

    const media = ["/v4-media/hero-papaji-veranda.png", "/v4-media/papaji-gentle-mobility.png", "/demo/replay-call.mp3"];
    for (const path of media) {
      const res = await request.get(path);
      expect(res.ok(), path).toBeTruthy();
    }

    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/Taya\s*ji/i);
  });

  test("hero audio control is present", async ({ page }) => {
    await page.goto("/index.html");
    const play = page.locator(".btn-play-audio").first();
    await expect(play).toBeVisible();
  });
});