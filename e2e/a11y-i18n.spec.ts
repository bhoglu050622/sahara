import { test, expect } from "./fixtures";
import AxeBuilder from "@axe-core/playwright";
import { demoLogin } from "./helpers";
import { UI_LOCALES } from "../src/lib/i18n/types";
import fs from "node:fs";
import path from "node:path";

const PAGES: { path: string; name: string; needsFamily?: boolean }[] = [
  { path: "/", name: "landing" },
  { path: "/login", name: "login" },
  { path: "/signup", name: "signup" },
  { path: "/safety", name: "safety" },
  { path: "/demo", name: "demo" },
  { path: "/family", name: "family-dashboard", needsFamily: true },
];

test("landing passes axe (critical only)", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .disableRules(["color-contrast"])
    .analyze();
  const critical = results.violations.filter((v) => v.impact === "critical");
  expect(critical, JSON.stringify(critical, null, 2)).toHaveLength(0);
});

test("language cookie persists on reload", async ({ page, baseURL }) => {
  const root = baseURL ?? "http://127.0.0.1:44320";
  await page.context().addCookies([{ name: "sahara_ui_locale", value: "pa", url: `${root}/` }]);
  await page.goto("/");
  await page.reload();
  const lang = await page.locator("html").getAttribute("lang");
  expect(lang).toMatch(/pa|pa-IN/i);
});

test.describe("screenshots · 6 pages × 14 locales", () => {
  const outDir = path.join(process.cwd(), "e2e-artifacts", "i18n-screenshots");
  test.beforeAll(() => fs.mkdirSync(outDir, { recursive: true }));

  for (const locale of UI_LOCALES) {
    test(`locale ${locale} pages render without overflow`, async ({ page }) => {
      const base = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:44320";
      await page.context().addCookies([{ name: "sahara_ui_locale", value: locale, url: `${base}/` }]);
      if (PAGES.some((p) => p.needsFamily)) {
        await demoLogin(page, "family");
      }
      for (const p of PAGES) {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(p.path);
        await page.waitForTimeout(400);
        const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
        const clientW = await page.evaluate(() => document.documentElement.clientWidth);
        expect(scrollW).toBeLessThanOrEqual(clientW + 8);
        await page.screenshot({
          path: path.join(outDir, `${p.name}-${locale}.png`),
          fullPage: true,
        });
      }
    });
  }
});