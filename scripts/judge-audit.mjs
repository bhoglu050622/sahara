/**
 * Judge-perspective walkthrough: screenshots every route on desktop and mobile,
 * and records console errors / layout problems.
 * Usage: PREFIX=after BASE_URL=http://127.0.0.1:43123 OUT_DIR=audit-screenshots node scripts/judge-audit.mjs
 * Needs Playwright: npm i --no-save playwright && npx playwright install chromium
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const base = process.env.BASE_URL || "http://127.0.0.1:43123";
const prefix = process.env.PREFIX || "audit";
const out = process.env.OUT_DIR || "audit-screenshots";
mkdirSync(out, { recursive: true });

const findings = [];
const browser = await chromium.launch();

async function shoot(page, name, full = true) {
  await page.screenshot({ path: `${out}/${prefix}-${name}.png`, fullPage: full });
}

async function audit(viewport, tag) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: tag === "mobile" ? 2 : 1 });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && findings.push(`[${tag}] console error on ${page.url()}: ${m.text()}`));
  page.on("pageerror", (e) => findings.push(`[${tag}] page error on ${page.url()}: ${e.message}`));

  const overflow = async (route) => {
    const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (w > 2) findings.push(`[${tag}] horizontal overflow ${w}px on ${route}`);
  };
  const smallText = async (route) => {
    const n = await page.evaluate(
      () =>
        [...document.querySelectorAll("main *")].filter((el) => {
          if (!el.childNodes.length || ![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) return false;
          const s = getComputedStyle(el);
          return parseFloat(s.fontSize) < 12 && s.visibility !== "hidden" && el.getClientRects().length;
        }).length,
    );
    if (n) findings.push(`[${tag}] ${n} text nodes under 12px on ${route}`);
  };

  await page.request.post(`${base}/api/reset`);

  for (const [route, name] of [
    ["/", "home"],
    ["/setup", "setup"],
    ["/call", "call-idle"],
    ["/whatsapp", "whatsapp"],
    ["/dashboard", "dashboard"],
  ]) {
    await page.goto(base + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    await overflow(route);
    await smallText(route);
    await shoot(page, `${tag}-${name}`);
  }

  if (tag === "desktop") {
    await page.goto(`${base}/call?demo=happy-path`, { waitUntil: "networkidle" });
    await page.waitForTimeout(9000);
    await shoot(page, `${tag}-call-happy-midrun`);
    await page.getByText("Call ended").first().waitFor({ timeout: 120000 });
    await page.waitForTimeout(1000);
    await shoot(page, `${tag}-call-happy-ended`);

    await page.getByText("Provider Event Log").first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(4500);
    const callEvent = page.getByText(/Outbound morning call/).first();
    const target = (await callEvent.count()) ? callEvent : page.getByText(/Daily WhatsApp summary to family/).first();
    await target.click();
    await page.getByText("Copy payload").first().waitFor({ timeout: 10000 });
    await page.addStyleTag({ content: "header{position:static !important} ul.divide-y{max-height:none !important}" });
    await page.waitForTimeout(400);
    await page.locator("li", { has: page.getByText("Copy payload") }).first().screenshot({ path: `${out}/${prefix}-${tag}-event-log-expanded.png` });

    await page.goto(`${base}/call?demo=red-flag`, { waitUntil: "networkidle" });
    await page.getByText(/Ruk jaiye/i).first().waitFor({ timeout: 120000 });
    await page.waitForTimeout(600);
    await shoot(page, `${tag}-call-red-flag`);
    await page.getByText("Call ended").first().waitFor({ timeout: 60000 });

    await page.goto(`${base}/whatsapp`, { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    await shoot(page, `${tag}-whatsapp-after-calls`);

    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Demo mode|Live providers/ }).click();
    await page.waitForTimeout(400);
    await shoot(page, `${tag}-provider-popover`, false);

    await page.goto(`${base}/dashboard`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    await shoot(page, `${tag}-dashboard-after-calls`);
  }

  const tour = await page.request.get(`${base}/tour`);
  if (tour.ok()) {
    await page.goto(`${base}/tour`, { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    await overflow("/tour");
    await smallText("/tour");
    await shoot(page, `${tag}-tour-problem`, false);
    if (tag === "desktop") {
      await page.getByText(/Ruk jaiye/).first().waitFor({ timeout: 90000 });
      await page.waitForTimeout(800);
      await shoot(page, `${tag}-tour-safety`, false);
    }
    await page.getByText("Main abhi call kar raha hoon").first().waitFor({ timeout: 120000 });
    await page.waitForTimeout(1200);
    await shoot(page, `${tag}-tour-family`, false);
    if (tag === "desktop") {
      await page.getByText("Exact request").first().waitFor({ timeout: 60000 });
      await page.waitForTimeout(1200);
      await shoot(page, `${tag}-tour-proof`, false);
      await page.getByText(/Now try it yourself/).first().waitFor({ timeout: 60000 });
      await page.waitForTimeout(800);
      await shoot(page, `${tag}-tour-complete`);
    }
  }

  // Server-down error state
  await page.route("**/api/state", (r) => r.fulfill({ status: 500, body: "{}" }));
  await page.goto(`${base}/dashboard`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await shoot(page, `${tag}-error-state`, false);
  await page.unroute("**/api/state");

  await ctx.close();
}

await audit({ width: 1280, height: 860 }, "desktop");
await audit({ width: 390, height: 844 }, "mobile");
await browser.close();

writeFileSync(path.join(tmpdir(), `judge-audit-${prefix}.json`), JSON.stringify(findings, null, 2));
console.log(findings.length ? findings.join("\n") : "no automated findings");
