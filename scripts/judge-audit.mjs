/**
 * Judge-perspective walkthrough: screenshots every route on desktop and mobile,
 * and records console errors / layout problems.
 * Usage: PREFIX=before BASE_URL=http://127.0.0.1:43123 node scripts/judge-audit.mjs
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const base = process.env.BASE_URL || "http://127.0.0.1:43123";
const prefix = process.env.PREFIX || "before";
const out = "/opt/cursor/artifacts";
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

writeFileSync(`/tmp/judge-audit-${prefix}.json`, JSON.stringify(findings, null, 2));
console.log(findings.length ? findings.join("\n") : "no automated findings");
