import { test, expect, type Page } from "./fixtures";
import { demoLogin } from "./helpers";
import { findEnglishCalendarLeaks, findLatinWordRuns } from "../src/lib/i18n/latin-runs";
import { UI_LOCALE_COOKIE } from "../src/lib/i18n/types";

/** Every app page route from src/app (21 paths). */
export const APP_ROUTES = [
  "/",
  "/login",
  "/signup",
  "/onboarding",
  "/setup",
  "/safety",
  "/demo",
  "/mic-test",
  "/call",
  "/dashboard",
  "/whatsapp",
  "/elder",
  "/elder/session",
  "/elder/sos",
  "/elder/history",
  "/elder/profile",
  "/family",
  "/family/schedule",
  "/family/whatsapp",
  "/family/settings",
  "/family/settings/integrations",
] as const;

/** Must match docs/plan-v2/phase-1-truth-pass.md task 1. */
export const BANNED_DEV_TEXT =
  /TWILIO_|META_WHATSAPP|OPENAI|EXOTEL_|\bL[0-3]\b|RUNG|रUNG|\bms\b|Fake |SpeechRecognition|hi-Latn|en-IN|pa-IN|gateway|Gateway|TwiML|ExoML|JSON|sandbox\)|undefined|NaN|TODO|lorem|STT|TTS|गेट|क्रेडिट/;

export function urlSkipsBannedCheck(url: string): boolean {
  try {
    return new URL(url).searchParams.has("debug");
  } catch {
    return url.includes("debug=1");
  }
}

export function findBannedDevMatches(text: string): string[] {
  const re = new RegExp(BANNED_DEV_TEXT.source, BANNED_DEV_TEXT.flags.includes("g") ? BANNED_DEV_TEXT.flags : `${BANNED_DEV_TEXT.flags}g`);
  const found = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    found.add(m[0]);
  }
  return [...found];
}

type VisitRole = "anonymous" | "elder" | "family";

async function prepareRole(page: Page, role: VisitRole) {
  await page.context().clearCookies();
  if (role === "anonymous") return;
  await demoLogin(page, role);
}

async function collectVisibleText(page: Page): Promise<string> {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(300);
  return page.evaluate(() => document.body?.innerText ?? "");
}

async function countHeaderLanguageControls(page: Page): Promise<number> {
  const header = page.locator("header").first();
  const byTestId = await header.locator('[data-testid="language-switcher"]').count();
  if (byTestId > 0) return byTestId;
  return header.getByRole("combobox").count();
}

test.describe("banned developer strings in visible UI", () => {
  for (const role of ["anonymous", "elder", "family"] as const) {
    test(`no banned visible text · ${role}`, async ({ page }) => {
      await prepareRole(page, role);
      const violations: string[] = [];

      for (const route of APP_ROUTES) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        if (urlSkipsBannedCheck(page.url())) continue;

        const text = await collectVisibleText(page);
        const matches = findBannedDevMatches(text);
        for (const match of matches) {
          violations.push(`${route} · ${role} · ${JSON.stringify(match)}`);
        }
      }

      expect(violations, violations.join("\n")).toEqual([]);
    });
  }

  test("?debug=1 exempts demo from banned-string expectations", async ({ page }) => {
    await page.goto("/demo?debug=1", { waitUntil: "domcontentloaded" });
    expect(urlSkipsBannedCheck(page.url())).toBe(true);
    await expect(page.getByTestId("judge-safety-probe")).toBeVisible();
  });
});

test.describe("runtime errors while browsing", () => {
  for (const role of ["anonymous", "elder", "family"] as const) {
    test(`no pageerror or console error · ${role}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (err) => {
        errors.push(`pageerror @ ${page.url()}: ${err.message}`);
      });
      page.on("console", (msg) => {
        if (msg.type() === "error") {
          errors.push(`console @ ${page.url()}: ${msg.text()}`);
        }
      });

      await prepareRole(page, role);
      for (const route of APP_ROUTES) {
        await page.goto(route, { waitUntil: "networkidle" });
        await page.waitForTimeout(200);
      }

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
});

test.describe("header language chrome", () => {
  const HEADER_PAGES = ["/", "/login", "/elder", "/family"] as const;

  for (const width of [1440, 390] as const) {
    test(`exactly one language control in header at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const counts: string[] = [];

      for (const route of HEADER_PAGES) {
        if (route === "/elder") await demoLogin(page, "elder");
        if (route === "/family") await demoLogin(page, "family");
        await page.goto(route, { waitUntil: "domcontentloaded" });
        const n = await countHeaderLanguageControls(page);
        counts.push(`${route}: ${n}`);
        expect(n, `language controls on ${route} at ${width}px`).toBe(1);
      }

      expect(counts.join(", ")).toBeTruthy();
    });
  }
});

test("anonymous GET /safety returns 200 and stays on /safety", async ({ page }) => {
  const res = await page.goto("/safety", { waitUntil: "domcontentloaded" });
  expect(res?.status()).toBe(200);
  expect(page.url()).toMatch(/\/safety(?:\?|$)/);
});

const ONE_LANGUAGE_ROUTES: { route: string; role: VisitRole }[] = [
  { route: "/", role: "anonymous" },
  { route: "/safety", role: "anonymous" },
  { route: "/demo", role: "anonymous" },
  { route: "/mic-test", role: "anonymous" },
  { route: "/login", role: "anonymous" },
  { route: "/elder", role: "elder" },
  { route: "/elder/profile", role: "elder" },
  { route: "/family", role: "family" },
];

async function collectOneLanguageText(page: Page): Promise<string> {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(300);
  return page.evaluate(() => {
    const root = document.querySelector("main") ?? document.querySelector("header");
    if (!root) return document.body?.innerText ?? "";
    const clone = root.cloneNode(true) as HTMLElement;
    clone.querySelectorAll("[data-transcript]").forEach((el) => el.remove());
    return clone.innerText ?? "";
  });
}

test.describe("one language per screen (Hindi UI)", () => {
  for (const { route, role } of ONE_LANGUAGE_ROUTES) {
    test(`no stray Latin word runs on ${route}`, async ({ page, baseURL, context }) => {
      await prepareRole(page, role);
      const host = baseURL ? new URL(baseURL).hostname : "127.0.0.1";
      await context.addCookies([
        { name: UI_LOCALE_COOKIE, value: "hi", path: "/", domain: host },
      ]);
      await page.goto(route, { waitUntil: "domcontentloaded" });
      if (urlSkipsBannedCheck(page.url())) return;

      const text = await collectOneLanguageText(page);
      const runs = findLatinWordRuns(text);
      const calendar = findEnglishCalendarLeaks(text);
      const leaks = [...runs, ...calendar];
      expect(leaks, leaks.join("\n")).toEqual([]);
    });
  }
});

test("mobile landing full page height at most 4800px", async ({ page }) => {
  // Imagery added in Phase 1b — more vertical bands on 390px viewports.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "networkidle" });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(height).toBeLessThanOrEqual(4800);
});