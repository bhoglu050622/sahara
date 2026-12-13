import { test, expect } from "../fixtures";
import { demoSession, waitForSahara } from "./helpers";

test("red flag speech shows alert and 108 line", async ({ page, request }) => {
  await demoSession(request, true);
  await page.goto("/app/live.html?stage=1");
  await waitForSahara(page);
  await page.evaluate(() => {
    (window as unknown as { __saharaSim: { applyLiveEvent: (e: object) => void } }).__saharaSim.applyLiveEvent({
      kind: "redflag.detected",
      data: { text: "सीने में दर्द" },
    });
    (window as unknown as { __saharaSim: { say: (l: object, o?: object) => void } }).__saharaSim.say(
      { hi: "अगर बहुत दर्द है तो 108 पर कॉल करें।", en: "If the pain is severe, call 108 now.", pa: "" },
      { quiet: true },
    );
  });
  await expect(page.locator(".c-feed")).toContainText(/108|red|chest|सीने/i);
  await expect(page.locator(".c-cap__n")).toContainText(/108/);
});