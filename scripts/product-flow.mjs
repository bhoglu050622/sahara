/**
 * Product flow screenshots.
 * Usage: PORT=43123 npm start & BASE_URL=http://127.0.0.1:43123 OUT_DIR=/opt/cursor/artifacts node scripts/product-flow.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:43123";
const OUT = process.env.OUT_DIR ?? "/opt/cursor/artifacts";

async function demoLogin(page, role) {
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.evaluate(async (r) => {
    await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: r }),
    });
  }, role);
}

async function snap(page, name, url, { width = 1280, action } = {}) {
  await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
  await page.goto(url, { waitUntil: "networkidle" });
  if (action) await action(page);
  await page.waitForTimeout(600);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log("wrote", file);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ locale: "hi-IN" });

  await snap(page, "landing-desktop", `${BASE}/`, { width: 1280 });
  await snap(page, "landing-mobile", `${BASE}/`, { width: 375 });
  await snap(page, "signup-desktop", `${BASE}/signup`, { width: 1280 });
  await snap(page, "login-otp-desktop", `${BASE}/login`, {
    width: 1280,
    action: async (p) => {
      await p.getByPlaceholder(/98XXX/).fill("9876543210");
      await p.getByRole("button", { name: /Continue/i }).click();
      await p.waitForTimeout(400);
    },
  });

  await page.goto(`${BASE}/signup`, { waitUntil: "networkidle" });
  await page.getByPlaceholder(/Ramesh/).fill("Screenshot User");
  await page.getByPlaceholder(/98XXX/).fill("9876501299");
  await page.getByRole("button", { name: /Continue/i }).click();
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: /elder doing exercises/i }).click();
  await page.getByRole("button", { name: /Next/i }).click();
  await page.waitForTimeout(400);
  await page.locator('input[inputmode="numeric"]').first().fill("123456");
  await page.getByRole("button", { name: /Create account/i }).click();
  await page.waitForURL(/\/onboarding/, { timeout: 15000 }).catch(() => {});
  await snap(page, "onboarding-desktop", `${BASE}/onboarding`, { width: 1280 });

  await demoLogin(page, "elder");
  await snap(page, "elder-session-1280", `${BASE}/elder/session?start=1`, { width: 1280, action: async (p) => p.waitForTimeout(2000) });
  await snap(page, "elder-session-800", `${BASE}/elder/session?start=1`, { width: 800, action: async (p) => p.waitForTimeout(2000) });
  await snap(page, "elder-session-mobile", `${BASE}/elder/session?start=1`, { width: 375, action: async (p) => p.waitForTimeout(1500) });

  await page.goto(`${BASE}/elder/session?start=1`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await page.getByRole("button", { name: /Accept/i }).click().catch(() => {});
  await page.waitForTimeout(4000);
  await page.getByRole("button", { name: /Show/i }).click().catch(() => {});
  await page.getByRole("button", { name: /Red-flag/i }).click().catch(() => {});
  await page.waitForTimeout(1500);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: path.join(OUT, "elder-red-flag-1280.png"), fullPage: true });
  console.log("wrote elder-red-flag-1280.png");

  await demoLogin(page, "family");
  await snap(page, "family-dashboard-1280", `${BASE}/family`, { width: 1280 });
  await snap(page, "family-whatsapp", `${BASE}/family/whatsapp`, { width: 1280 });
  await snap(page, "family-integrations", `${BASE}/family/settings/integrations`, { width: 1280 });

  await page.goto(`${BASE}/family/whatsapp`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const reply = page.getByRole("button", { name: /Main abhi call|जवाब दें/i }).first();
  if (await reply.isVisible().catch(() => false)) {
    await reply.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT, "family-alert-quick-reply.png"), fullPage: true });
    console.log("wrote family-alert-quick-reply.png");
  }

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});