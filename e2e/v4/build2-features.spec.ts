import { test, expect, type Page } from "@playwright/test";

const E2E_ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "e2e-stage-admin";

function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push("console: " + m.text());
  });
  page.on("response", (r) => {
    if (r.status() === 404 && !r.url().includes("favicon")) problems.push("404: " + r.url());
  });
  return problems;
}

test.describe("v4-build2 judge features", () => {
  test("home: honest badges, no Taya ji, jury modal via click and Shift+J, sandbox link", async ({ page }) => {
    const problems = watch(page);
    await page.goto("/");
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/Taya/i);
    expect(body).not.toMatch(/AI · Wispr Flow/);
    await expect(page.locator('[data-testid="judge-sandbox-link"]')).toHaveAttribute("href", /\/app#judge-sandbox/);

    await page.locator('[data-testid="jury-qa-trigger"]').first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/estimate/i);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("Shift+J");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    expect(problems, problems.join("\n")).toEqual([]);
  });

  test("/app: off-script interruption -> calm check, Rohit + physio update, telemetry shows SSE", async ({ page }) => {
    const problems = watch(page);
    await page.goto("/app#judge-sandbox");
    await expect(page.locator('[data-testid="judge-sandbox"]')).toBeVisible();

    await page.locator('[data-testid="telemetry-toggle"]').click();
    await expect(page.locator('[data-testid="telemetry-drawer"]')).toBeVisible();
    await page.waitForTimeout(800);

    await page.locator('[data-testid="sandbox-trigger-pain"]').click();
    await expect(page.locator('[data-testid="sandbox-calm-check"]')).toBeVisible();
    await expect(page.locator('[data-testid="sandbox-whatsapp-card"]')).toContainText(/Rohit|Papa ji/);
    await expect(page.locator('[data-testid="sandbox-physio-log"]')).toContainText(/Neha|Papa ji|pain|dard/i);
    await expect(page.locator('[data-testid="sandbox-bargein-ms"]')).toHaveText(/^\s*\d+(\.\d+)?\s*(ms)?\s*$/);
    await expect(page.locator('[data-testid="telemetry-events"]')).toContainText(/sandbox|interrupt|safety/i, { timeout: 10_000 });
    await expect(page.locator('[data-testid="telemetry-drawer"]')).toContainText("0 B");

    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("Shift+T");
    await expect(page.locator('[data-testid="telemetry-drawer"]')).toBeHidden();
    expect(problems, problems.join("\n")).toEqual([]);
  });

  test("/app/video-call loads with Stop 9", async ({ page }) => {
    const problems = watch(page);
    await page.goto("/app/video-call");
    await expect(page.getByRole("button", { name: /Start gentle session/i })).toBeVisible();
    expect(await page.locator("body").innerText()).not.toMatch(/Taya/i);
    expect(problems, problems.join("\n")).toEqual([]);
  });

  test("/api/v4/health is public and leaks no secrets", async ({ request }) => {
    const res = await request.get("/api/v4/health");
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.providers).toBeTruthy();
    expect(json.offlineAssets).toBeTruthy();
    expect(JSON.stringify(json)).not.toMatch(/scrypt\$|sk-|AAAAAAAAAAAAAAAA/);
  });

  test("/admin: readiness checklist renders from /api/v4/health", async ({ page }) => {
    test.skip(Boolean(process.env.E2E_SKIP_ADMIN_LOGIN), "no admin password for this server");
    const problems = watch(page);
    await page.goto("/admin");
    await page.locator('input[type="password"]').fill(E2E_ADMIN_PASSWORD);
    await page.getByRole("button", { name: /sign in|log in|unlock/i }).click();
    const panel = page.locator('[data-testid="readiness-checklist"]');
    await expect(panel).toBeVisible({ timeout: 15_000 });
    await expect(panel.locator('[data-testid^="readiness-row-"]').first()).toBeVisible();
    await page.locator('[data-testid="readiness-recheck"]').click();
    await expect(panel.locator('[data-testid^="readiness-row-"]').first()).toBeVisible();
    expect(problems.filter((p) => !p.includes("401")), problems.join("\n")).toEqual([]);
  });
});
