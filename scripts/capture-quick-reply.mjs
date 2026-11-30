import fs from "node:fs";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:43123";
const OUT_DIR = process.env.OUT_DIR ?? "./screenshots";
const OUT = `${OUT_DIR}/family-alert-quick-reply.png`;
fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await page.evaluate(async () => {
  await fetch("/api/auth/demo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: "elder" }),
  });
});
await page.goto(`${BASE}/elder/session?start=1`, { waitUntil: "networkidle" });
await page.waitForTimeout(2500);
await page.getByRole("button", { name: /Accept/i }).click().catch(() => {});
await page.waitForTimeout(4000);
const show = page.locator("button").filter({ hasText: /^Show$/ });
await show.first().click().catch(() => {});
await page.getByRole("button", { name: /Red-flag/i }).click().catch(() => {});
await page.waitForTimeout(5000);
await page.goto(`${BASE}/`);
await page.evaluate(async () => {
  await fetch("/api/auth/demo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: "family" }),
  });
});
await page.goto(`${BASE}/family/whatsapp`, { waitUntil: "networkidle" });
await page.waitForTimeout(2000);
const btn = page.getByRole("button", { name: /Main abhi call|जवाब दें/i }).first();
if (await btn.isVisible().catch(() => false)) await btn.click();
await page.waitForTimeout(800);
await page.screenshot({ path: OUT, fullPage: true });
console.log("wrote", OUT, "reply_clicked:", await btn.isVisible().catch(() => false));
await browser.close();