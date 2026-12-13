import { test, expect } from "./fixtures";
import { demoLogin } from "./helpers";

const SCREENS = [
  { path: "/family", role: "family" as const, variant: "dashboard" },
  { path: "/family/whatsapp", role: "family" as const, variant: "whatsapp" },
  { path: "/elder/history", role: "elder" as const, variant: "history" },
  { path: "/family/settings/integrations", role: "family" as const, variant: "integrations" },
  { path: "/family/schedule", role: "family" as const, variant: "schedule" },
] as const;

const STATES = ["loading", "empty", "error"] as const;

for (const screen of SCREENS) {
  for (const state of STATES) {
    test(`${screen.path} ?state=${state} shows data-screen-${screen.variant}-${state}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      await demoLogin(page, screen.role);
      await page.goto(`${screen.path}?state=${state}`);
      await expect(page.getByTestId(`data-screen-${screen.variant}-${state}`)).toBeVisible();
      expect(errors, `console errors on ${screen.path}?state=${state}`).toEqual([]);
    });
  }
}