/**
 * Screenshots: landing + elder session in hi/en, language menu open.
 * Usage: BASE_URL=http://127.0.0.1:43123 OUT_DIR=./screenshots node scripts/language-screenshots.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:43123";
const OUT = process.env.OUT_DIR ?? "./screenshots";

async function setLocale(page, locale) {
  const origin = new URL(BASE).origin;
  await page.context().addCookies([{ name: "sahara_ui_locale", value: locale, url: origin + "/" }]);
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const btn = page.getByRole("button", { name: locale === "en-IN" ? /English/i : /हिंदी|हिन्दी/ });
  if (await btn.isVisible().catch(() => false)) await btn.click();
  await page.waitForTimeout(400);
}

async function openLanguageMenu(page) {
  const globe = page.locator('button[aria-label*="Language"], button[aria-label*="भाषा"]').first();
  const mobile = page.locator('button:has-text("अ"), button:has-text("A")').first();
  if (await globe.isVisible().catch(() => false)) await globe.click();
  else if (await mobile.isVisible().catch(() => false)) await mobile.click();
  await page.waitForTimeout(400);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  for (const locale of ["hi", "en-IN", "pa", "ur"]) {
    await setLocale(page, locale);
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, `landing-${locale}.png`), fullPage: true });
    console.log("wrote", `landing-${locale}.png`);

    await page.evaluate(async () => {
      await fetch("/api/auth/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: "elder" }) });
    });
    await page.goto(`${BASE}/elder/session?start=1`, { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(OUT, `elder-session-${locale}.png`), fullPage: true });
    console.log("wrote", `elder-session-${locale}.png`);
  }

  await setLocale(page, "hi");
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await openLanguageMenu(page);
  await page.screenshot({ path: path.join(OUT, "language-menu-open.png"), fullPage: false });
  console.log("wrote language-menu-open.png");

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});