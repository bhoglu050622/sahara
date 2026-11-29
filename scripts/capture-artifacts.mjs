/**
 * Captures distinct verification screenshots against a live Sahara server.
 * Usage: BASE_URL=http://127.0.0.1:43123 node scripts/capture-artifacts.mjs
 */
import { chromium } from "playwright";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const base = process.env.BASE_URL || "http://127.0.0.1:43123";
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });

function sha(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

// 1) Home CTA
await page.goto(`${base}/`, { waitUntil: "networkidle" });
await page.getByRole("link", { name: /Try the judge demo, no keys needed$/i }).first().waitFor({ timeout: 15000 });
await page.getByText("जज डेमो").first().waitFor({ timeout: 10000 });
await page.screenshot({ path: `${out}/01-home-judge-demo-cta.png`, fullPage: true });

// 2) Call idle — Judge Demo personas
await page.goto(`${base}/call`, { waitUntil: "networkidle" });
await page.getByText("Judge Demo", { exact: false }).first().waitFor({ timeout: 20000 });
await page.getByRole("button", { name: /Happy Path/i }).waitFor();
await page.screenshot({ path: `${out}/02-call-judge-demo-personas.png`, fullPage: true });

// 3) Happy path mid-run — IVR bar + intent badges
await page.goto(`${base}/call?demo=happy-path`, { waitUntil: "networkidle" });
await page.getByText("GATHER", { exact: false }).first().waitFor({ timeout: 25000 });
await page.waitForTimeout(3500);
const hasIntent = await page.getByText(/intent:/i).first().isVisible().catch(() => false);
if (!hasIntent) await page.waitForTimeout(4000);
await page.screenshot({ path: `${out}/03-happy-path-ivr-badges.png`, fullPage: true });

// 4) Red-flag stop (wait for safety copy, not the static IVR label)
await page.goto(`${base}/call?demo=red-flag`, { waitUntil: "networkidle" });
await page.getByText(/chakkar aa raha hai/i).first().waitFor({ timeout: 120000 });
await page.getByText(/Ruk jaiye/i).first().waitFor({ timeout: 30000 });
await page.getByText(/RED FLAG/i).first().waitFor({ timeout: 10000 }).catch(() => {});
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/04-red-flag-stop.png`, fullPage: true });

// 5) Event log with payload (after happy path completes fresh)
await page.goto(`${base}/call?demo=happy-path`, { waitUntil: "networkidle" });
await page.getByText("Call ended", { exact: false }).first().waitFor({ timeout: 120000 });
await page.getByText("Provider Event Log", { exact: false }).first().scrollIntoViewIfNeeded();
await page.getByText(/Outbound morning call to|Daily WhatsApp summary|URGENT WhatsApp/i).first().waitFor({ timeout: 20000 });
await page.getByText(/Outbound morning call to|Daily WhatsApp summary|URGENT WhatsApp/i).first().click();
await page.getByText("Copy payload").first().waitFor({ timeout: 10000 });
await page.getByText("Demo mode: this is exactly what would be sent").first().waitFor({ timeout: 5000 });
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/05-event-log-payload.png`, fullPage: true });

// 6) WhatsApp ticks + quick reply (red-flag leaves urgent alert)
await page.goto(`${base}/whatsapp`, { waitUntil: "networkidle" });
await page.waitForTimeout(2500);
const replyBtn = page.getByRole("button", { name: /Reply: Main abhi/i });
if (await replyBtn.count()) {
  await replyBtn.first().scrollIntoViewIfNeeded();
} else {
  await page.goto(`${base}/call?demo=red-flag`);
  await page.getByText("Call ended", { exact: false }).first().waitFor({ timeout: 90000 });
  await page.goto(`${base}/whatsapp`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
}
await page.getByRole("button", { name: /Reply: Main abhi/i }).first().waitFor({ timeout: 15000 }).catch(() => {});
await page.screenshot({ path: `${out}/06-whatsapp-ticks-quick-reply.png`, fullPage: true });
const qr = page.getByRole("button", { name: /Reply: Main abhi/i });
if (await qr.count()) {
  await qr.first().click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/06b-whatsapp-after-reply.png`, fullPage: true });
}

// 7) Dashboard acknowledged alert
await page.goto(`${base}/dashboard`, { waitUntil: "networkidle" });
await page.waitForTimeout(1000);
await page.screenshot({ path: `${out}/07-dashboard-acknowledged.png`, fullPage: true });

await browser.close();

const files = [
  "01-home-judge-demo-cta.png",
  "02-call-judge-demo-personas.png",
  "03-happy-path-ivr-badges.png",
  "04-red-flag-stop.png",
  "05-event-log-payload.png",
  "06-whatsapp-ticks-quick-reply.png",
  "07-dashboard-acknowledged.png",
];
console.log("SHA256 prefixes (must differ):");
for (const f of files) {
  try {
    console.log(f, sha(`${out}/${f}`));
  } catch (e) {
    console.log(f, "MISSING", e.message);
  }
}
// Friendly aliases for reports
const aliases = {
  "01-home-judge-demo-cta.png": "sahara-home-judge-demo-cta.png",
  "03-happy-path-ivr-badges.png": "sahara-happy-path-ivr-badges.png",
  "04-red-flag-stop.png": "sahara-red-flag-stop.png",
  "05-event-log-payload.png": "sahara-event-log-payload.png",
  "06-whatsapp-ticks-quick-reply.png": "sahara-whatsapp-ticks-quick-reply.png",
  "07-dashboard-acknowledged.png": "sahara-dashboard-acknowledged.png",
  "02-call-judge-demo-personas.png": "sahara-call-judge-demo-personas.png",
};
for (const [src, dst] of Object.entries(aliases)) {
  try {
    copyFileSync(`${out}/${src}`, `${out}/${dst}`);
  } catch {
    /* skip */
  }
}
console.log("Done:", out);