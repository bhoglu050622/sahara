/**
 * Product flow screenshots for hackathon submission.
 * Usage: PORT=43123 npm start & BASE_URL=http://127.0.0.1:43123 OUT_DIR=/opt/cursor/artifacts node scripts/product-flow.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:43123";
const OUT = process.env.OUT_DIR ?? "/opt/cursor/artifacts";

async function snap(page, name, url, { width, action } = {}) {
  if (width) await page.setViewportSize({ width, height: width < 500 ? 844 : 800 });
  await page.goto(url, { waitUntil: "networkidle" });
  if (action) await action(page);
  await page.waitForTimeout(800);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log("wrote", file);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ locale: "hi-IN" });
  const page = await context.newPage();

  await snap(page, "landing-desktop", `${BASE}/`, { width: 1280 });
  await snap(page, "landing-mobile", `${BASE}/`, { width: 390 });

  await snap(page, "signup-desktop", `${BASE}/signup`, { width: 1280 });
  await snap(page, "login-desktop", `${BASE}/login`, { width: 1280 });

  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /बुज़ुर्ग के रूप में/i }).click();
  await page.waitForURL(/\/elder\/session/);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(OUT, "elder-session-desktop.png"), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(OUT, "elder-session-mobile.png"), fullPage: true });

  await page.goto(`${BASE}/`);
  await page.evaluate(async () => {
    await fetch("/api/auth/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: "family" }) });
  });
  await page.goto(`${BASE}/family`);
  await page.waitForURL(/\/family/);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT, "family-dashboard-desktop.png"), fullPage: true });

  await page.goto(`${BASE}/family/whatsapp`, { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(OUT, "family-whatsapp.png"), fullPage: true });

  await page.goto(`${BASE}/family/settings/integrations`, { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(OUT, "family-integrations.png"), fullPage: true });

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});