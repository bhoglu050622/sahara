#!/usr/bin/env node
const base = process.env.SAHARA_WEB_URL ?? "http://127.0.0.1:3100";
const token = process.env.SAHARA_ADMIN_TOKEN?.trim();

if (!token) {
  console.log("[v3-scheduler] SAHARA_ADMIN_TOKEN unset — scheduler idle (exit 0)");
  process.exit(0);
}

const intervalMs = 20_000;

async function tick() {
  try {
    const res = await fetch(`${base}/api/v3/jobs/tick`, {
      method: "POST",
      headers: { "x-sahara-admin-token": token },
    });
    if (!res.ok) console.warn("[v3-scheduler] tick failed", res.status);
  } catch (e) {
    console.warn("[v3-scheduler] tick error", e.message);
  }
}

await tick();
setInterval(tick, intervalMs);