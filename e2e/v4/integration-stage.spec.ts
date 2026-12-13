import { test, expect } from "@playwright/test";

const E2E_ADMIN_PASSWORD = "e2e-stage-admin";

const KEY_PAGES = ["/", "/app/live", "/app/dashboard", "/app/physio", "/app/video-call", "/admin"];

const V4_MEDIA = [
  "/v4-media/hero-papaji-veranda.png",
  "/v4-media/papaji-gentle-mobility.png",
  "/v4-media/rohit-bengaluru-whatsapp.png",
  "/v4-media/video-companion-physio.png",
  "/v4-media/hero-papaji-motion.mp4",
  "/v4-media/mediapipe/wasm/vision_wasm_internal.wasm",
  "/v4-media/mediapipe/models/pose_landmarker_lite.task",
];

test.describe("v4 stage integration", () => {
  test("key pages load with zero document 404s", async ({ page }) => {
    const notFound: string[] = [];
    page.on("response", (res) => {
      const url = res.url();
      if (res.status() === 404 && !url.includes("favicon")) notFound.push(url);
    });
    for (const path of KEY_PAGES) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const text = await page.locator("body").innerText();
      expect(text).not.toMatch(/Taya\s*ji/i);
    }
    expect(notFound, notFound.join("\n")).toEqual([]);
  });

  test("v4-media assets return 200 for anonymous visitors", async ({ request }) => {
    for (const path of V4_MEDIA) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
    }
  });

  test("badges and mode pill on home and app pages", async ({ page }) => {
    await page.goto("/index.html");
    await expect(page.locator(".ai-badge").first()).toBeVisible();
    await expect(page.locator("[data-sahara-mode-pill]")).toBeVisible();
    await page.goto("/app/live");
    await expect(page.locator("[data-sahara-mode-pill]")).toBeVisible();
  });

  test("video-call stop-9 keyboard under 300 ms", async ({ page }) => {
    await page.goto("/app/video-call");
    await page.getByTestId("video-start").click();
    await expect(page.getByTestId("video-stop9")).toBeVisible({ timeout: 15_000 });
    const latencyMs = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        const start = performance.now();
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "9", bubbles: true }));
        const t0 = performance.now();
        const tick = () => {
          const el = document.querySelector('[data-testid="video-stop9-ms"]');
          const m = /(\d+)\s*ms/.exec(el?.textContent ?? "");
          if (m) resolve(Number(m[1]));
          else if (performance.now() - t0 > 800) resolve(Math.round(performance.now() - start));
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    });
    console.log(`stop-9 latency ms: ${latencyMs}`);
    expect(latencyMs).toBeLessThan(300);
  });

  test("event on live appears on dashboard via SSE", async ({ browser, request, baseURL }) => {
    const dash = await browser.newPage();
    await dash.goto("/app/dashboard");
    await dash.waitForTimeout(1500);
    const origin = baseURL ?? "http://127.0.0.1:3100";
    const posted = await request.post(`${origin}/api/v4/events`, {
      headers: {
        Origin: origin,
        Referer: `${origin}/app/live`,
      },
      data: {
        type: "guardrail.audit",
        source: "audio_call",
        elderId: "demo-elder-papa-ji",
        demo: true,
        payload: { note: "e2e-sse-bridge", latencyMs: 42 },
      },
    });
    expect(posted.status()).toBe(200);
    await expect(dash.locator("[data-v4-sse-feed]")).toContainText("e2e-sse-bridge", { timeout: 10_000 });
    await dash.close();
  });

  test("admin login masks secrets and blocks unauthenticated providers API", async ({ page, request }) => {
    const api = await request.get("/api/admin/providers");
    expect(api.status()).toBe(401);

    await page.goto("/admin");
    await page.locator('input[type="password"]').fill(E2E_ADMIN_PASSWORD);
    await page.getByRole("button", { name: /sign in|log in|unlock/i }).click();
    await expect(page.getByText(/Demo\/Live modes/i)).toBeVisible({ timeout: 15_000 });

    const sarvamRow = page.locator("tr", { has: page.locator("td", { hasText: "sarvam" }) });
    await sarvamRow.getByRole("button", { name: "Set key" }).click();
    await sarvamRow.getByPlaceholder("apiKey").fill("sk-fake-integration-key-9999");
    await sarvamRow.getByRole("button", { name: /Encrypt/i }).click();
    await expect(sarvamRow.locator("td").nth(2)).toContainText("9999", { timeout: 10_000 });
    const html = await page.content();
    expect(html).not.toContain("sk-fake-integration-key-9999");
  });
});