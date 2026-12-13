import { test, expect } from "./fixtures";
import { demoLogin, installSpeechStub } from "./helpers";

const HERO = ["hi", "hi-Latn", "en-IN", "pa"] as const;

test.describe("local call · hero locales", () => {
  for (const locale of HERO) {
    test(`call locale select includes ${locale}`, async ({ page }) => {
      await installSpeechStub(page);
      await demoLogin(page, "elder");
      await page.goto(`/elder/session?start=1`);
      const select = page.getByTestId("call-locale-select");
      await expect(select).toBeVisible({ timeout: 15_000 });
      if (locale !== "hi") {
        await select.selectOption(locale);
      }
      await expect(select).toHaveValue(locale === "hi-Latn" ? "hi-Latn" : locale);
    });
  }

  test("L2 local call completes with speech stub", async ({ page }) => {
    await installSpeechStub(page);
    await demoLogin(page, "elder");
    await page.addInitScript(() => {
      (window as unknown as { __saharaUtterance: string }).__saharaUtterance = "haan ji";
    });
    await page.goto("/elder/session?mode=local&start=1");
    await page.getByRole("button", { name: /Accept call|कॉल उठाएँ/i }).click({ timeout: 15_000 });
    const ptt = page.getByTestId("push-to-talk");
    await expect(ptt).toBeVisible({ timeout: 20_000 });
    await ptt.click();
    await page.waitForTimeout(1500);
    await expect(page.getByTestId("call-mode-chip")).toContainText(/Browser|ब्राउज़र|Offline|ऑफ़लाइन/i);
  });
});