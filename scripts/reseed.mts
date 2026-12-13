#!/usr/bin/env npx tsx
/**
 * Reseed the canonical demo store (not visitor sandboxes).
 *
 *   npx tsx scripts/reseed.mts --target=local --confirm
 *   npx tsx scripts/reseed.mts --target=live --confirm --i-have-amans-ok
 */
import path from "node:path";
import { runWithStoreContext } from "../src/lib/server/store-context";
import { reseedActiveStore } from "../src/lib/server/store";

function flag(name: string): boolean {
  return process.argv.includes(name);
}

function arg(name: string): string | undefined {
  const eq = `${name}=`;
  const hit = process.argv.find((a) => a === name || a.startsWith(eq));
  if (!hit) return undefined;
  if (hit.startsWith(eq)) return hit.slice(eq.length);
  const i = process.argv.indexOf(hit);
  return process.argv[i + 1];
}

const target = arg("--target") ?? "local";
const confirm = flag("--confirm");
const amansOk = flag("--i-have-amans-ok");

if (!confirm) {
  console.error("Refusing to run without --confirm (dry run only).");
  console.error("This would wipe the canonical Sahara store and rebuild rolling demo data.");
  process.exit(1);
}

if (target === "live" && !amansOk) {
  console.error("Live reseed refused: pass --i-have-amans-ok after Aman approves.");
  process.exit(2);
}

const dataRoot =
  process.env.DATA_DIR ??
  (process.env.VERCEL ? path.join("/tmp", "sahara") : path.join(process.cwd(), "data"));
const redisPrefix = process.env.SAHARA_REDIS_PREFIX || "sahara:demo";

console.log("About to wipe and reseed the canonical store:");
console.log(`  target: ${target}`);
console.log(`  file:   ${path.join(dataRoot, "sahara.json")}`);
console.log(`  redis:  ${redisPrefix}:* (visitor sandboxes under ${redisPrefix}:sbx:* are kept)`);

if (target === "local") {
  runWithStoreContext({}, () => {
    const data = reseedActiveStore();
    console.log(`Reseeded locally: ${data.sessions.length} sessions, seededAt=${data.seededAt}`);
  });
  process.exit(0);
}

if (target === "live") {
  const token = process.env.SAHARA_ADMIN_TOKEN?.trim();
  const base = process.env.WEB_INTERNAL_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (!token) {
    console.error("SAHARA_ADMIN_TOKEN is required for live reseed.");
    process.exit(3);
  }
  if (!base) {
    console.error("Set WEB_INTERNAL_URL or VERCEL_URL for live reseed HTTP call.");
    process.exit(4);
  }
  const url = base.startsWith("http") ? `${base}/api/reset` : `https://${base}/api/reset`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "x-sahara-reseed": "i-have-amans-ok" },
  });
  const body = await res.text();
  if (!res.ok) {
    console.error(`Live reseed failed (${res.status}): ${body}`);
    process.exit(5);
  }
  console.log(`Live reseed OK: ${body}`);
  process.exit(0);
}

console.error(`Unknown --target=${target}; use local or live.`);
process.exit(1);