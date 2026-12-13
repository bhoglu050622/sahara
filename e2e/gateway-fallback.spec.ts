import { test, expect } from "./fixtures";
import { demoLogin, installSpeechStub } from "./helpers";

async function gatewayReachable(): Promise<boolean> {
  try {
    const res = await fetch("http://127.0.0.1:8080/health", { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
}

test("unreachable gateway WS falls back to offline voice within 3s", async ({ page }) => {
  await installSpeechStub(page);
  await demoLogin(page, "elder");
  await page.route("**/api/demo/gateway-stream", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ wsUrl: "ws://127.0.0.1:1/refused", callId: "e2e-fallback" }),
    });
  });
  await page.goto("/elder/session?mode=gateway&start=1");
  await page.getByRole("button", { name: /Accept call|कॉल उठाएँ/i }).click({ timeout: 20_000 });
  const chip = page.getByTestId("call-mode-chip");
  await expect(chip).toContainText(/Offline voice|ऑफ़लाइन|ਔਫ਼ਲਾਈਨ/i, { timeout: 3500 });
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(/Could not load|Voice gateway unreachable — continuing/i);
  await expect(page.getByTestId("push-to-talk")).toBeVisible();
});

test("gateway killed mid-call continues on L2", async ({ page }) => {
  const gwUp = await gatewayReachable();
  if (!gwUp) {
    test.skip(true, "voice gateway not running on :8080 — start npm run start:all to exercise live kill");
  }
  await installSpeechStub(page);
  // Simulate the gateway dying mid-call: every gateway socket is dropped 2 s after it opens.
  await page.addInitScript(() => {
    const Orig = window.WebSocket;
    const Patched = function (url: string | URL, protocols?: string | string[]) {
      const sock = new Orig(url, protocols);
      if (String(url).includes(":8080/")) {
        sock.addEventListener("open", () => {
          (window as unknown as { __gwOpened?: boolean }).__gwOpened = true;
          setTimeout(() => sock.close(), 2000);
        });
      }
      return sock;
    } as unknown as typeof WebSocket;
    Object.assign(Patched, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
    Patched.prototype = Orig.prototype;
    window.WebSocket = Patched;
  });
  await demoLogin(page, "elder");
  await page.goto("/elder/session?mode=gateway&start=1");
  await page.getByRole("button", { name: /Accept call|कॉल उठाएँ/i }).click({ timeout: 20_000 });
  await expect(page.getByTestId("call-mode-chip")).toContainText(/Voice by Sarvam|Sarvam/i, { timeout: 5000 });
  await page.waitForFunction(() => (window as unknown as { __gwOpened?: boolean }).__gwOpened === true, null, {
    timeout: 10_000,
  });
  const dropAt = Date.now();
  await expect(page.getByTestId("call-mode-chip")).toContainText(/Offline voice|ऑफ़लाइन|ਔਫ਼ਲਾਈਨ/i, {
    timeout: 6000,
  });
  // 2 s until the drop + at most 3 s to switch to the local engine
  expect(Date.now() - dropAt).toBeLessThan(5500);
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(/Could not load|Voice gateway unreachable — continuing|error/i);
  await expect(page.getByTestId("push-to-talk")).toBeVisible();
});
