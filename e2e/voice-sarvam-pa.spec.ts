/* eslint-disable react-hooks/rules-of-hooks -- Playwright fixture `use` callback, not React */
import fs from "node:fs";
import path from "node:path";
import { test as base, expect } from "./fixtures";
import { demoLogin } from "./helpers";

const PA_CHEST = path.join(process.cwd(), "e2e/fixtures/audio/pa-chest-pain.wav");
const fixturesReady = fs.existsSync(PA_CHEST);

async function gatewayReachable(): Promise<boolean> {
  try {
    const res = await fetch("http://127.0.0.1:8080/health", { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
}

const test = base.extend({
  launchOptions: async ({ launchOptions }, use) => {
    if (!fixturesReady) {
      await use(launchOptions);
      return;
    }
    const args = [
      ...(launchOptions?.args ?? []),
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      `--use-file-for-fake-audio-capture=${PA_CHEST}`,
    ];
    await use({ ...launchOptions, args });
  },
});

test("Punjabi fake audio routes to gateway session", async ({ page }) => {
  if (!fixturesReady) {
    test.skip(true, "missing e2e/fixtures/audio/pa-chest-pain.wav — run node scripts/make-audio-fixtures.mjs");
  }
  if (!(await gatewayReachable())) {
    test.skip(true, "voice gateway not running on :8080 — start npm run start:all");
  }
  const audioUrls: string[] = [];
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url.includes("/clips/") || url.includes("/api/tts")) audioUrls.push(url);
    await route.continue();
  });
  await page.context().grantPermissions(["microphone"]);
  await demoLogin(page, "elder");
  await page.goto("/elder/session?mode=gateway&start=1");
  await page.getByTestId("call-locale-select").selectOption("pa");
  await page.getByRole("button", { name: /Accept call|कॉल उठाएँ|ਉਠਾਓ/i }).click({ timeout: 20_000 });
  await expect(page.getByTestId("push-to-talk")).toBeVisible({ timeout: 35_000 });
  await expect(page.getByTestId("transcript")).toContainText(/ਛਾਤੀ|ਦਰਦ|chest/i, { timeout: 45_000 });
  await expect(page.getByTestId("safety-halt")).toBeVisible({ timeout: 20_000 });
  expect(audioUrls.some((u) => u.includes("/clips/") || u.includes("/api/tts"))).toBe(true);
});