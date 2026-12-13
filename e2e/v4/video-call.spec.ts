import { test, expect } from "../fixtures";

test.describe("v4 video companion (/app/video-call)", () => {
  test("start, language bar, stop 9 under 300 ms, no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/app/video-call");
    await expect(page.getByRole("heading", { name: /Video companion/i })).toBeVisible();
    await expect(page.getByTestId("video-start")).toContainText(/Start today.s session/i);
    await expect(page.getByTestId("language-bar").getByRole("radio")).toHaveCount(12);
    await expect(page.getByTestId("lang-auto")).toHaveAttribute("aria-checked", "true");
    await page.getByTestId("lang-ta-IN").click();
    await expect(page.getByTestId("lang-ta-IN")).toHaveAttribute("aria-checked", "true");

    await page.getByTestId("video-start").click();
    await expect(page.getByTestId("video-stop9")).toBeVisible({ timeout: 15_000 });

    const latencyMs = await page.evaluate(async () => {
      const btn = document.querySelector('[data-testid="video-stop9"]') as HTMLButtonElement | null;
      if (!btn) return 999;
      const arm = performance.now();
      btn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      btn.click();
      await new Promise((r) => requestAnimationFrame(() => r(undefined)));
      const el = document.querySelector('[data-testid="video-stop9-ms"]');
      const text = el?.textContent ?? "";
      const match = /Stopped in (\d+) ms/.exec(text);
      if (match) return Number(match[1]);
      return Math.round(performance.now() - arm);
    });

    expect(latencyMs).toBeLessThan(300);
    await expect(page.getByTestId("video-stop9-ms")).toBeVisible();
    await expect(page.getByTestId("safety-calm")).toBeVisible();
    await expect(page.getByTestId("rohit-alert-preview")).toContainText(/Rohit alerted on WhatsApp/i);

    const ignored = errors.filter(
      (e) => !e.includes("/api/v4/events") && !e.includes("Failed to fetch"),
    );
    expect(ignored).toEqual([]);
  });
});