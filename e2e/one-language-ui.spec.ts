import { test, expect } from "./fixtures";
import { demoLogin } from "./helpers";

/** Devanagari letters (exclude danda shared with Gurmukhi punctuation band). */
const DEVANAGARI_LETTERS = /[\u0900-\u0963]|[\u0966-\u097F]/;

const ROUTES = ["/", "/safety", "/demo", "/elder", "/family"] as const;

async function setUiLocale(page: import("@playwright/test").Page, baseURL: string | undefined, locale: string) {
  const root = baseURL ?? "http://127.0.0.1:44320";
  await page.context().addCookies([{ name: "sahara_ui_locale", value: locale, url: `${root}/` }]);
}

async function visibleTextWithoutLogoAndLang(page: import("@playwright/test").Page): Promise<string> {
  return page.evaluate(() => {
    const chunks: string[] = [];
    const header = document.querySelector("header");
    if (header) {
      const h = header.cloneNode(true) as HTMLElement;
      h.querySelectorAll('[data-testid="language-switcher"]').forEach((el) => el.remove());
      h.querySelectorAll(".wordmark-deva").forEach((el) => el.remove());
      chunks.push(h.innerText);
    }
    const main =
      document.querySelector("main") ??
      document.querySelector("[data-page]") ??
      document.querySelector(".min-h-screen > .mx-auto");
    if (main) {
      const m = main.cloneNode(true) as HTMLElement;
      m.querySelectorAll('[data-testid="judge-probe-locale"]').forEach((el) => el.remove());
      chunks.push(m.innerText);
    }
    return chunks.join("\n");
  });
}

for (const locale of ["en-IN", "hi-Latn"] as const) {
  test.describe(`one language per screen · ${locale}`, () => {
    test.beforeEach(async ({ page, baseURL }) => {
      await setUiLocale(page, baseURL, locale);
    });

    for (const route of ROUTES) {
      test(`${route} has no Devanagari outside logo and language switcher`, async ({ page, baseURL }) => {
        if (route === "/family") {
          const root = baseURL ?? "http://127.0.0.1:44320";
          await page.request.post(`${root}/api/demo/reset`);
          await demoLogin(page, "family");
        }
        if (route === "/elder") {
          await demoLogin(page, "elder");
        }
        await page.goto(route);
        await page.waitForLoadState("domcontentloaded");
        if (route === "/elder" || route === "/family") {
          await page.getByRole("button", { name: /log out|logout/i }).waitFor({ state: "visible", timeout: 30_000 });
        }
        const cleaned = await visibleTextWithoutLogoAndLang(page);
        expect(cleaned).not.toMatch(DEVANAGARI_LETTERS);
      });
    }
  });
}