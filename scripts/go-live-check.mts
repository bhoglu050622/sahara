#!/usr/bin/env npx tsx
/**
 * Local go-live readiness (no deploy). Probes a production `next start` build.
 * Usage:
 *   npm run build && npm run go-live-check
 *   npm run go-live-check -- --base-url=http://127.0.0.1:44320  # server already up
 *   npm run go-live-check -- --skip-build
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SESSION_SECRET, SESSION_COOKIE } from "../src/lib/auth/constants";
import {
  checkBootGuardRejectsDefault,
  checkHealthPayload,
  checkHealthProvidersUseMockWhenKeysMissing,
  checkHttpSecurityHeaders,
  checkLiveBootGuard,
  checkLiveEnvNames,
  checkProviderMocksWhenKeysMissing,
  missingProviderKeysForGoLive,
  type GoLiveCheck,
} from "../src/lib/go-live/checks";

/** Merge `.env.local` key presence for static checks; never log values. */
function envForNameChecks(): NodeJS.ProcessEnv {
  const merged = { ...process.env };
  const envLocal = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envLocal)) return merged;
  const text = fs.readFileSync(envLocal, "utf8");
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (value.length > 0) merged[key] = value;
  }
  return merged;
}

const args = process.argv.slice(2);
const skipBuild = args.includes("--skip-build");
const baseUrlArg = args.find((a) => a.startsWith("--base-url="))?.split("=")[1];
const PORT_RANGE = [44320, 44321, 44322, 44323, 44324, 44325, 44326, 44327, 44328, 44329] as const;

function logCheck(c: GoLiveCheck) {
  const mark = c.ok ? "✓" : c.severity === "fail" ? "✗" : "○";
  console.log(`  ${mark} ${c.id}: ${c.detail}`);
}

async function waitForHealth(baseUrl: string, ms = 90_000): Promise<void> {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${baseUrl}/api/health`);
}

function pickPort(): number {
  for (const port of PORT_RANGE) {
    const r = spawnSync("lsof", ["-i", `:${port}`, "-t"], { encoding: "utf8" });
    if (r.status !== 0 || !r.stdout.trim()) return port;
  }
  return PORT_RANGE[0];
}

function ensureBuild(): void {
  const nextDir = path.join(process.cwd(), ".next");
  if (skipBuild && fs.existsSync(nextDir)) return;
  if (fs.existsSync(nextDir)) return;
  console.log("==> production build missing; running npm run build …");
  const r = spawnSync("npm", ["run", "build"], { stdio: "inherit", cwd: process.cwd() });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

async function bootGuardSubprocess(port: number): Promise<GoLiveCheck> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [path.join(process.cwd(), "node_modules/next/dist/bin/next"), "start", "-p", String(port)],
      {
        env: {
          ...process.env,
          SAHARA_MODE: "live",
          SAHARA_SESSION_SECRET: DEFAULT_SESSION_SECRET,
          NODE_ENV: "production",
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let stderr = "";
    child.stderr?.on("data", (d) => {
      stderr += String(d);
    });
    const finish = (ok: boolean, detail: string) => {
      if (child.exitCode == null) child.kill("SIGTERM");
      resolve({ id: "boot_guard_subprocess", ok, severity: ok ? "info" : "fail", detail });
    };
    child.on("exit", (code) => {
      const refused =
        code !== 0 ||
        stderr.includes("Refusing to start") ||
        stderr.includes("requires SAHARA_SESSION_SECRET") ||
        stderr.includes("must not be the repository default");
      finish(refused, refused
        ? "Production server refuses SAHARA_MODE=live with the default session secret"
        : `Expected refusal; exit code ${code ?? "?"}`);
    });
    setTimeout(() => {
      if (stderr.includes("Refusing to start") || stderr.includes("repository default")) {
        finish(true, "Production server refused live boot with default secret (stderr)");
      } else if (child.exitCode != null) {
        finish(child.exitCode !== 0, `next start exited with ${child.exitCode}`);
      } else {
        child.kill("SIGTERM");
        finish(false, "Timed out: live + default secret did not fail fast within 12s");
      }
    }, 12_000);
  });
}

async function probeRunningServer(baseUrl: string): Promise<GoLiveCheck[]> {
  const checks: GoLiveCheck[] = [];
  const home = await fetch(baseUrl, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
  checks.push(checkHttpSecurityHeaders(home.headers));

  const healthRes = await fetch(`${baseUrl}/api/health?deep=1`, { signal: AbortSignal.timeout(15_000) });
  checks.push({
    id: "health_http",
    ok: healthRes.ok,
    severity: healthRes.ok ? "info" : "fail",
    detail: healthRes.ok ? `GET /api/health?deep=1 → ${healthRes.status}` : `Health HTTP ${healthRes.status}`,
  });
  if (healthRes.ok) {
    const body = (await healthRes.json()) as Parameters<typeof checkHealthPayload>[0];
    checks.push(...checkHealthPayload(body));
    checks.push(...checkHealthProvidersUseMockWhenKeysMissing(body, envForNameChecks()));
  }

  const forged = `${Buffer.from(JSON.stringify({ userId: "x", role: "family", onboardingComplete: true })).toString("base64url")}.forgedsig`;
  const sessions = await fetch(`${baseUrl}/api/sessions`, {
    headers: { Cookie: `${SESSION_COOKIE}=${forged}` },
    signal: AbortSignal.timeout(15_000),
  });
  checks.push({
    id: "forged_cookie",
    ok: sessions.status === 401,
    severity: sessions.status === 401 ? "info" : "fail",
    detail: `Forged session cookie → /api/sessions ${sessions.status} (want 401)`,
  });

  const rlPhone = "+919876543210";
  let blocked429 = false;
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`${baseUrl}/api/auth/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: rlPhone }),
      signal: AbortSignal.timeout(15_000),
    });
    if (r.status === 429) {
      blocked429 = true;
      break;
    }
  }
  checks.push({
    id: "rate_limit_otp",
    ok: blocked429,
    severity: blocked429 ? "info" : "fail",
    detail: blocked429
      ? "OTP send rate limit returns 429 after repeated sends"
      : "Expected 429 on repeated OTP sends (same phone)",
  });

  const reset = await fetch(`${baseUrl}/api/reset`, { method: "POST", signal: AbortSignal.timeout(15_000) });
  checks.push({
    id: "reset_unauthenticated",
    ok: reset.status === 401 || reset.status === 404,
    severity: reset.status === 401 || reset.status === 404 ? "info" : "warn",
    detail: `POST /api/reset without admin token → ${reset.status}`,
  });

  return checks;
}

async function main() {
  console.log(`\nSahara go-live check (local only) · ${new Date().toISOString()}\n`);

  const envNames = envForNameChecks();
  const staticChecks: GoLiveCheck[] = [
    ...checkLiveEnvNames(envNames),
    checkBootGuardRejectsDefault(),
    checkLiveBootGuard(envNames),
    ...checkProviderMocksWhenKeysMissing(envNames),
  ];

  const missingKeys = missingProviderKeysForGoLive(envNames);
  if (missingKeys.length > 0) {
    staticChecks.push({
      id: "needs_key_summary",
      ok: true,
      severity: "info",
      detail: `Provider keys still missing (mock/fake OK until GO): ${missingKeys.slice(0, 8).join(", ")}${missingKeys.length > 8 ? "…" : ""}`,
    });
  }

  console.log("Static checks (env names only, no secret values):\n");
  for (const c of staticChecks) logCheck(c);

  ensureBuild();

  let child: ChildProcess | undefined;
  let baseUrl = baseUrlArg;
  if (!baseUrl) {
    const port = pickPort();
    baseUrl = `http://127.0.0.1:${port}`;
    console.log(`\nStarting production server at ${baseUrl} …\n`);
    child = spawn("npx", ["next", "start", "-p", String(port)], {
      cwd: process.cwd(),
      env: { ...process.env, NODE_ENV: "production" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    try {
      await waitForHealth(baseUrl);
    } catch (e) {
      child.kill("SIGTERM");
      console.error(e);
      process.exit(1);
    }
  }

  const bootPort = pickPort() + 100;
  const bootCheck = await bootGuardSubprocess(bootPort);
  logCheck(bootCheck);

  console.log("\nHTTP checks against production build:\n");
  const httpChecks = await probeRunningServer(baseUrl);
  for (const c of httpChecks) logCheck(c);

  if (child) {
    child.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 300));
  }

  const all = [...staticChecks, bootCheck, ...httpChecks];
  const red = all.some((c) => !c.ok && c.severity === "fail");
  console.log(red ? "\nStatus: RED — fix failed checks before go-live.\n" : "\nStatus: green for local readiness (deploy still needs Aman's GO).\n");
  process.exit(red ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});