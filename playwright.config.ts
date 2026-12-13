import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Next.js runs dotenv-expand over process.env keys that also appear in .env.local, which would
// mangle "$" inside the e2e scrypt hash. Escape "$" only when .env.local defines the same key.
const LOCAL_ENV = fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8") : "";
const e2eEnv = (key: string, value: string) =>
  new RegExp("^" + key + "=", "m").test(LOCAL_ENV) ? value.replace(/\$/g, "\\$") : value;

const PORT = Number(process.env.E2E_PORT ?? 44320);
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html", { open: "never", outputFolder: "e2e-report" }]],
  timeout: 120_000,
  use: {
    baseURL,
    // Never play sound through the machine speakers during tests (see e2e/fixtures.ts).
    launchOptions: { args: ["--mute-audio"] },
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: `npx next start -p ${PORT}`,
        url: `${baseURL}/api/health`,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
        env: {
          ...process.env,
          SAHARA_MODE: "demo",
          SAHARA_COOKIE_SECURE: "0",
          PORT: String(PORT),
          // Keep e2e fixtures (fake vault keys, seeded store) out of the real local data dir.
          DATA_DIR: process.env.E2E_DATA_DIR ?? "data/e2e",
          ADMIN_SESSION_SECRET: "e2e-playwright-admin-session-secret-32",
          ADMIN_PASSWORD_HASH: e2eEnv(
            "ADMIN_PASSWORD_HASH",
            "scrypt$16384$8$1$KMap1r9FKAhDvjq8o1medQ==$rexifwWDMaYkWwiekQ8mWKCiawIex5nfpWt0tRUIKKE=",
          ),
          ADMIN_MASTER_KEY: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
        },
      },
});