import { test, expect } from "./fixtures";
import { DEMO_OTP, fetchDemoOtp } from "./helpers";

test.describe("signup, OTP, onboarding", () => {
  test("signup with sandbox OTP completes onboarding shell", async ({ page }) => {
    const phone = `98765${String(Date.now()).slice(-5)}`;
    await page.goto("/signup");
    await page.getByPlaceholder(/Ramesh|नाम/i).fill("E2E Signup");
    await page.getByPlaceholder(/98XXX|मोबाइल/i).fill(phone);
    await page.getByRole("button", { name: /Continue|आगे/i }).click();
    await page.getByRole("button", { name: /elder doing exercises|बुज़ुर्ग|exercise/i }).click();
    await page.getByRole("button", { name: /Next|अगला/i }).click();
    const code = await fetchDemoOtp(page, phone);
    await page.locator('input[inputmode="numeric"]').first().fill(code);
    await page.getByRole("button", { name: /Create account|खाता/i }).click();
    await page.waitForURL(/\/onboarding/, { timeout: 30_000 });
    await expect(page).toHaveURL(/\/onboarding/);
  });

  test("demo elder login via OTP", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder(/98XXX|मोबाइल/i).fill("9800011001");
    await page.getByRole("button", { name: /Continue|आगे/i }).click();
    await page.locator('input[inputmode="numeric"]').first().fill(DEMO_OTP);
    await page.getByRole("button", { name: /Log in|लॉग इन/i }).click();
    await page.waitForURL(/\/(elder|family)/, { timeout: 30_000 });
  });
});