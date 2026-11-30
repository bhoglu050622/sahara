/**
 * Capture 2x screenshots for hackathon pitch deck.
 * Usage: BASE_URL=http://127.0.0.1:43123 node scripts/hackathon-deck-shots.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:43124";
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "docs", ".deck-assets");

async function setLocale(page, locale) {
  const origin = new URL(BASE).origin;
  await page.context().addCookies([{ name: "sahara_ui_locale", value: locale, url: origin + "/" }]);
}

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

async function snap(page, name, url, { width = 1280, action, clip } = {}) {
  await page.setViewportSize({ width, height: 900 });
  if (url) await page.goto(url, { waitUntil: "networkidle" });
  if (action) await action(page);
  await page.waitForTimeout(600);
  const file = path.join(OUT, name);
  await page.screenshot({
    path: file,
    fullPage: false,
    ...(clip ? { clip } : {}),
  });
  console.log("wrote", file);
  return file;
}

async function continueAuth(page) {
  await page.getByRole("button", { name: /Continue|आगे/i }).click();
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ deviceScaleFactor: 2 });
  const page = await context.newPage();

  await setLocale(page, "hi");
  await snap(page, "landing-hi-2x.png", `${BASE}/`, {
    action: async (p) => {
      await p.waitForTimeout(400);
    },
  });

  await setLocale(page, "en");
  await snap(page, "landing-en-2x.png", `${BASE}/`, { action: async (p) => p.waitForTimeout(400) });

  await setLocale(page, "en");
  await page.goto(`${BASE}/signup`, { waitUntil: "domcontentloaded" });
  await page.getByPlaceholder(/Ramesh/).waitFor({ timeout: 15000 });
  await page.getByPlaceholder(/Ramesh/).fill("Deck User");
  await page.getByPlaceholder(/98XXX/).fill("9876507777");
  await continueAuth(page);
  await page.waitForTimeout(500);
  await snap(page, "onboarding-otp-2x.png", null);

  await demoLogin(page, "elder");
  await snap(page, "elder-session-2x.png", `${BASE}/elder/session?start=1`, {
    width: 1280,
    action: async (p) => {
      await p.waitForTimeout(2500);
      await p.getByRole("button", { name: /Accept|उठाएँ/i }).click().catch(() => {});
      await p.waitForTimeout(3500);
    },
  });

  await demoLogin(page, "elder");
  await page.goto(`${BASE}/elder/session?start=1`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await page.getByRole("button", { name: /Accept|उठाएँ/i }).click().catch(() => {});
  await page.waitForTimeout(3000);
  await page.getByRole("button", { name: /Show|दिखाएँ|practice/i }).click().catch(() => {});
  await page.getByRole("button", { name: /Red-flag|chest|सीने/i }).click().catch(() => {});
  await page.waitForTimeout(2500);
  await snap(page, "elder-red-flag-2x.png", null, { width: 1280 });

  await demoLogin(page, "family");
  await snap(page, "family-dashboard-2x.png", `${BASE}/family`, { width: 1280 });

  await page.goto(`${BASE}/family/whatsapp`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const reply = page.getByRole("button", { name: /Main abhi call|जवाब/i }).first();
  if (await reply.isVisible().catch(() => false)) await reply.click();
  await snap(page, "family-whatsapp-reply-2x.png", null, { width: 1280 });

  await snap(page, "integrations-2x.png", `${BASE}/family/settings/integrations`, {
    width: 1280,
    action: async (p) => {
      const tab = p.getByRole("button", { name: /Twilio|Exotel|WhatsApp|Meta/i }).first();
      if (await tab.isVisible().catch(() => false)) await tab.click();
      await p.waitForTimeout(500);
    },
  });

  await setLocale(page, "hi");
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /हिंदी|English/i }).first().click();
  await page.waitForTimeout(400);
  await snap(page, "language-menu-2x.png", null, { width: 1280, clip: { x: 700, y: 0, width: 580, height: 420 } });

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});