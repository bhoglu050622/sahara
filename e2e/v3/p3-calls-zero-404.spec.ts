import { test, expect } from "../fixtures";
import { CALL_PAGES, isSilentStubUrl } from "./p3-helpers";

for (const path of CALL_PAGES) {
  test.describe("P3 calls pages: zero 404 assets @ " + path, () => {
    test("sub-requests return 200 or skip external", async ({ page }) => {
      const bad: string[] = [];
      const silentRefs: string[] = [];
      page.on("response", (res) => {
        const url = res.url();
        if (res.status() === 404) bad.push(url);
        if (res.request().resourceType() === "script" || res.request().resourceType() === "stylesheet") {
          if (isSilentStubUrl(url)) silentRefs.push(url);
        }
      });
      await page.goto(path, { waitUntil: "networkidle" });
      await page.waitForFunction(() => !!document.querySelector("[data-guardrail]"), undefined, {
        timeout: 20_000,
      });
      const optional404 = bad.filter(
        (u) => !u.includes("/shared/audio-player.js") && !u.includes("/shared/ai-badge.css"),
      );
      expect(optional404, "unexpected 404: " + optional404.join(", ")).toEqual([]);
      expect(silentRefs, "silent stub clips must not be linked").toEqual([]);
      await expect(page.locator("[data-sim]")).toBeVisible();
      await expect(page.locator("[data-guardrail]")).toBeVisible({ timeout: 15_000 });
    });
  });
}