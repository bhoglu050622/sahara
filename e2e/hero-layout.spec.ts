import { test, expect } from "./fixtures";
import { demoLogin } from "./helpers";

// The floating call card must never cover the hero CTAs.
for (const width of [1024, 1280, 1440]) {
  test(`hero call card does not cover the CTAs at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const card = page.locator(".surface-call").first();
    await expect(card).toBeVisible();
    const c = (await card.boundingBox())!;
    for (const name of [/Family dashboard/, /Try as elder/]) {
      const b = (await page.locator("a, button").filter({ hasText: name }).first().boundingBox())!;
      const overlap =
        Math.max(0, Math.min(b.x + b.width, c.x + c.width) - Math.max(b.x, c.x)) *
        Math.max(0, Math.min(b.y + b.height, c.y + c.height) - Math.max(b.y, c.y));
      expect(overlap, `${name} overlapped by call card`).toBe(0);
    }
  });
}

test("elder header fits a 360px phone without horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await demoLogin(page, "elder");
  for (const path of ["/elder", "/call"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(w, `${path} scrollWidth`).toBeLessThanOrEqual(360);
    // nothing in the header may be clipped off the right edge
    const right = await page.evaluate(() =>
      Math.max(...[...document.querySelectorAll("header a, header button")].map((e) => e.getBoundingClientRect().right)),
    );
    expect(right, `${path} header right edge`).toBeLessThanOrEqual(360);
  }
});
