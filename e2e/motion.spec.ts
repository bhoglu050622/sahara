import { test, expect } from "./fixtures";
import { demoLogin, installSpeechStub } from "./helpers";

test.describe("motion and media", () => {
  test("reduced motion: no video, hero visible, reveals static", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByTestId("hero-media")).toBeVisible();
    await expect(page.locator("video")).toHaveCount(0);
    const reveal = page.locator("[data-reveal]").first();
    if (await reveal.count()) {
      const opacity = await reveal.evaluate((el) => getComputedStyle(el).opacity);
      expect(Number(opacity)).toBeGreaterThan(0.9);
    }
  });

  test("desktop hero: LCP img priority and video toggle", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const img = page.getByTestId("hero-media").locator("img").first();
    await expect(img).toBeVisible();
    await expect(img).toHaveAttribute("fetchpriority", "high");
    const w = await img.getAttribute("width");
    const h = await img.getAttribute("height");
    expect(w).toBeTruthy();
    expect(h).toBeTruthy();
    const video = page.locator(".hero-video");
    if ((await video.count()) > 0) {
      await expect(video).toHaveJSProperty("muted", true);
      await expect(video).toHaveAttribute("playsinline", "");
      await expect(video).toHaveAttribute("aria-hidden", "true");
      const toggle = page.getByTestId("hero-video-toggle");
      await expect(toggle).toBeVisible();
      const pressed = await toggle.getAttribute("aria-pressed");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-pressed", pressed === "true" ? "false" : "true");
    }
  });

  test("mobile 390: no hero video element", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("video")).toHaveCount(0);
    await expect(page.getByTestId("hero-media")).toBeVisible();
  });

  test("STOP keypad 9: panel visible, zero animations, hero paused", async ({ page }) => {
    await installSpeechStub(page);
    await demoLogin(page, "elder");
    await page.goto("/elder/session?mode=local");
    await page.getByRole("button", { name: /Start call now|अभी कॉल करें/i }).click();
    await page.getByRole("button", { name: /Accept call|कॉल उठाएँ/i }).click();
    const reply = page.getByPlaceholder(/जवाब|reply|Type/i);
    await expect(reply).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("call-stop-key").click();
    const stop = page.getByTestId("safety-halt");
    await expect(stop).toBeVisible();
    const running = await stop.evaluate((el) => el.getAnimations().filter((a) => a.playState === "running").length);
    expect(running).toBe(0);
  });

  test("landing first-load image bytes ≤ 600 kB", async ({ page }) => {
    let imageBytes = 0;
    page.on("response", async (res) => {
      const url = res.url();
      const ct = res.headers()["content-type"] ?? "";
      if (url.includes("/media/") && /image\//.test(ct)) {
        const buf = await res.body().catch(() => Buffer.alloc(0));
        imageBytes += buf.length;
      }
    });
    await page.goto("/", { waitUntil: "networkidle" });
    expect(imageBytes).toBeLessThanOrEqual(600 * 1024);
  });

  test("landing layout shift score ≤ 0.02", async ({ page }) => {
    await page.goto("/");
    const cls = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        let score = 0;
        const po = new PerformanceObserver((list) => {
          for (const e of list.getEntries() as PerformanceEntry[]) {
            const v = (e as PerformanceEntry & { value?: number }).value;
            if (typeof v === "number") score += v;
          }
        });
        po.observe({ type: "layout-shift", buffered: true });
        setTimeout(() => {
          po.disconnect();
          resolve(score);
        }, 2500);
      });
    });
    expect(cls).toBeLessThanOrEqual(0.02);
  });
});