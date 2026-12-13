#!/usr/bin/env node
/**
 * Start Next.js (44320) + voice gateway (8080). No extra deps — prefixed logs, shared shutdown.
 */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const production = process.argv.includes("--prod");
const GW_PORT = process.env.SAHARA_GATEWAY_PORT?.trim() || "8180";

function parseEnvLocal(into) {
  const file = path.join(repoRoot, ".env.local");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (value.length > 0) into[key] = value;
  }
}

function prefixStream(stream, tag) {
  let buf = "";
  stream.on("data", (chunk) => {
    buf += chunk.toString();
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (line.length > 0) console.log(`[${tag}] ${line}`);
    }
  });
  stream.on("end", () => {
    if (buf.length > 0) console.log(`[${tag}] ${buf}`);
  });
}

const sharedEnv = { ...process.env };
parseEnvLocal(sharedEnv);
const WEB_PORT = sharedEnv.SAHARA_WEB_PORT?.trim() || sharedEnv.PORT?.trim() || "3100";
// Web and gateway talk over /api/internal with a shared admin token and sign stream URLs
// with a shared secret. When .env.local has none, mint per-run values (never printed).
if (!sharedEnv.SAHARA_ADMIN_TOKEN?.trim()) sharedEnv.SAHARA_ADMIN_TOKEN = randomBytes(24).toString("hex");
if (!sharedEnv.STREAM_SIGNING_SECRET?.trim()) sharedEnv.STREAM_SIGNING_SECRET = randomBytes(32).toString("hex");

const sarvamKey = (sharedEnv.SARVAM_API_KEY ?? "").trim();
const gatewayEnv = {
  ...sharedEnv,
  GATEWAY_PORT: GW_PORT,
  PORT: GW_PORT,
  STT: sarvamKey ? "sarvam" : sharedEnv.STT?.trim() || "stub",
  CARRIER: sharedEnv.CARRIER?.trim() || "fake",
};
const webEnv = {
  ...sharedEnv,
  PORT: WEB_PORT,
  GATEWAY_INTERNAL_URL: sharedEnv.GATEWAY_INTERNAL_URL?.trim() || `http://127.0.0.1:${GW_PORT}`,
};

const children = [];
let exiting = false;

function shutdown(code = 0) {
  if (exiting) return;
  exiting = true;
  for (const child of children) {
    try {
      child.kill("SIGTERM");
    } catch {
      /* already dead */
    }
  }
  setTimeout(() => process.exit(code), 400);
}

function spawnTagged(tag, command, args, env) {
  const child = spawn(command, args, {
    cwd: repoRoot,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  prefixStream(child.stdout, tag);
  prefixStream(child.stderr, tag);
  child.on("exit", (code, signal) => {
    if (exiting) return;
    const why = signal ? `signal ${signal}` : `code ${code ?? 1}`;
    console.error(`[${tag}] exited (${why}) — stopping all`);
    shutdown(typeof code === "number" ? code : 1);
  });
  children.push(child);
  return child;
}

spawnTagged("gw", "npx", ["tsx", "services/voice-gateway/src/server.ts"], gatewayEnv);

const webArgs = production
  ? ["next", "start", "-p", WEB_PORT]
  : ["next", "dev", "-p", WEB_PORT];
spawnTagged("web", "npx", webArgs, webEnv);

const schedulerOn = (sharedEnv.SAHARA_SCHEDULER ?? "on").toLowerCase() !== "off";
if (schedulerOn) {
  spawnTagged("v3-scheduler", "node", ["scripts/v3/scheduler.mjs"], {
    ...sharedEnv,
    SAHARA_WEB_URL: sharedEnv.SAHARA_WEB_URL?.trim() || `http://127.0.0.1:${WEB_PORT}`,
  });
}

console.log(
  `[start-all] web http://127.0.0.1:${WEB_PORT} · gateway http://127.0.0.1:${GW_PORT} (${production ? "prod" : "dev"})`,
);

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));