import { test, expect } from "./fixtures";
import { demoLogin, installSpeechStub } from "./helpers";

/** Devanagari letters (exclude shared danda U+0964–U+0965 used in Gurmukhi too). */
const DEVANAGARI_LETTERS = /[\u0900-\u0963]|[\u0966-\u097F]/;

test("Punjabi call STOP screen uses call locale (no Devanagari; Latin only 112)", async ({ page }) => {
  await installSpeechStub(page);
  await demoLogin(page, "elder");
  await page.goto("/elder/session?mode=local");
  await page.getByTestId("call-locale-select").selectOption("pa");
  await page.getByRole("button", { name: /Start call now|अभी कॉल करें/i }).click();
  await page.getByRole("button", { name: /Accept call|कॉल उठाएँ/i }).click();
  const reply = page.getByPlaceholder(/जवाब|reply|Type/i);
  await expect(reply).toBeVisible({ timeout: 30_000 });
  await reply.fill("seene mein dard ho raha hai");
  await page.getByRole("button", { name: /Send|भेजें/i }).click();

  const stop = page.getByTestId("safety-halt");
  await expect(stop).toBeVisible({ timeout: 20_000 });
  const text = await stop.innerText();
  expect(text).not.toMatch(DEVANAGARI_LETTERS);
  const withoutQuote = text.replace(/“[^”]+”/, "");
  const latinWords = withoutQuote.match(/[A-Za-z]{2,}/g) ?? [];
  for (const word of latinWords) {
    if (/^(Rohit|Prasad)$/i.test(word)) continue;
    expect(word.replace(/\D/g, "")).toBe("112");
  }
});

test("/demo loads without hydration pageerror", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/demo", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  expect(errors.filter((m) => /hydrat|418|Text content/i.test(m))).toEqual([]);
});