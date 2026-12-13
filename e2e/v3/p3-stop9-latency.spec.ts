import { test, expect } from "../fixtures";

test.describe("P3 STOP-9 on call simulator", () => {
  test("key 9 dispatches sahara:stop9 with low latency", async ({ page }) => {
    await page.goto("/calls/stop.html");
    await page.waitForSelector("[data-sim]");
    const ms = await page.evaluate(() => {
      const root = document.querySelector("[data-sim]") as unknown as {
        _sim?: {
          state: (s: string) => void;
          _stop9Arm?: number;
          press: (k: string, o: object) => void;
        };
      };
      const sim = root?._sim;
      if (!sim) return 999;
      let reported = 999;
      document.addEventListener(
        "sahara:stop9",
        (e) => {
          reported = (e as CustomEvent<{ ms: number }>).detail?.ms ?? 999;
        },
        { once: true },
      );
      sim.state("live");
      sim._stop9Arm = performance.now();
      sim.press("9", { user: true });
      return reported;
    });
    expect(ms).toBeLessThan(100);
    await expect(page.locator("[data-stop9-ms]")).toBeVisible();
  });
});