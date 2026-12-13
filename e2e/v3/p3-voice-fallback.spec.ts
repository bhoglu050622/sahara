import { test, expect } from "../fixtures";

test.describe("P3 SaharaVoice feature-detect", () => {
  test("calls page loads without throw when SaharaVoice absent or present", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/calls/active.html");
    await page.waitForTimeout(500);
    const ok = await page.evaluate(() => {
      const V = (window as unknown as { SaharaVoice?: { start?: unknown } }).SaharaVoice;
      if (!V) return "absent";
      if (typeof V.start !== "function") return "broken";
      return "ok";
    });
    expect(["absent", "ok", "broken"]).toContain(ok);
    expect(errors.filter((m) => /SaharaVoice|voice-input/i.test(m))).toEqual([]);
  });
});