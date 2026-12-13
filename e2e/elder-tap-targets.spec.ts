import { test, expect } from "./fixtures";
import { demoLogin } from "./helpers";

const MIN_TAP_PX = 44;

async function assertInteractiveHeights(page: import("@playwright/test").Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("domcontentloaded");
  const sizes = await page.evaluate(() => {
    const sel = "button, a[href], [role='button']";
    return [...document.querySelectorAll(sel)].map((el) => {
      const r = el.getBoundingClientRect();
      return { h: r.height, tag: el.tagName, href: (el as HTMLAnchorElement).href ?? "" };
    });
  });
  const visible = sizes.filter((s) => s.h > 0);
  expect(visible.length, `no interactive controls on ${path}`).toBeGreaterThan(0);
  for (const s of visible) {
    expect(s.h, `${path} control height ${s.h}`).toBeGreaterThanOrEqual(MIN_TAP_PX);
  }
}

test.describe("elder tap targets @390px", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await demoLogin(page, "elder");
  });

  test("/elder primary and SOS controls", async ({ page }) => {
    await assertInteractiveHeights(page, "/elder");
  });

  test("/elder/session start screen", async ({ page }) => {
    await assertInteractiveHeights(page, "/elder/session?start=1");
  });

  test("/elder/sos", async ({ page }) => {
    await assertInteractiveHeights(page, "/elder/sos");
  });
});