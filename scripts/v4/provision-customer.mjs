#!/usr/bin/env node
/**
 * Idempotent real-customer cast (Rohit, Papa ji, Dr. Neha Mehta) into data/sahara.json.
 * Respects DATA_DIR. Never deletes unrelated store records.
 *
 *   npm run provision-customer
 *   DATA_DIR=/path/to/fixture npm run provision-customer
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const tsx = path.join(root, "node_modules", ".bin", "tsx");
const entry = path.join(root, "src", "v4", "server", "provision-customer.ts");

if (!fs.existsSync(tsx)) {
  console.error("tsx not found — run npm install in the repo root first.");
  process.exit(1);
}

const run = spawnSync(tsx, ["--conditions=react-server", entry, "--run"], {
  cwd: root,
  env: process.env,
  stdio: "inherit",
});

process.exit(run.status === 0 ? 0 : 1);