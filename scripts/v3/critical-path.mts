#!/usr/bin/env npx tsx
/**
 * HTTP smoke for the v3 critical path (stub mode).
 * Usage: npx tsx scripts/v3/critical-path.mts --base http://127.0.0.1:3105
 */

const args = process.argv.slice(2);
const baseIdx = args.indexOf("--base");
const base = (baseIdx >= 0 ? args[baseIdx + 1] : process.env.PLAYWRIGHT_BASE_URL) ?? "http://127.0.0.1:3105";
const api = base.replace(/\/$/, "") + "/api/v3";

type Row = { step: string; ok: boolean; ms: number; note?: string };
const rows: Row[] = [];

async function json(method: string, path: string, body?: unknown) {
  const t0 = performance.now();
  const res = await fetch(api + path, {
    method,
    headers: { "Content-Type": "application/json", cookie: cookieHeader },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  const ms = Math.round(performance.now() - t0);
  return { ok: res.ok, ms, data, status: res.status };
}

let cookieHeader = "";

async function main() {
  const session = await json("POST", "/demo/session", { role: "family", stage: true });
  rows.push({ step: "demo/session (stage)", ok: session.ok, ms: session.ms });
  const setCookie = (globalThis as unknown as { __lastSetCookie?: string }).__lastSetCookie;
  void setCookie;

  const elderId = session.data?.elderId as string | undefined;
  if (!elderId) {
    printTable();
    process.exit(1);
  }

  const health = await json("GET", "/health");
  rows.push({ step: "health", ok: health.ok, ms: health.ms });

  const state = await json("GET", `/state?elderId=${encodeURIComponent(elderId)}`);
  rows.push({ step: "state", ok: state.ok, ms: state.ms });

  const start = await json("POST", "/calls/start", { elderId, carrier: "auto", reason: "manual" });
  rows.push({ step: "calls/start", ok: start.ok, ms: start.ms });
  const callId = (start.data?.callId as string) || "stub-call";

  const stopT0 = performance.now();
  const dtmf9 = await json("POST", `/telephony/fake/${callId}/input`, { type: "dtmf", digit: "9" });
  const stopMs = Math.round(performance.now() - stopT0);
  rows.push({ step: "dtmf 9 stop latency", ok: dtmf9.ok && stopMs < 500, ms: stopMs, note: dtmf9.ok ? "" : "route stub" });

  const adv = await json("POST", "/demo/advance", { ms: 30_000 });
  rows.push({ step: "demo/advance 30s", ok: adv.ok, ms: adv.ms });

  const calm = await json("POST", `/telephony/fake/${callId}/input`, { type: "dtmf", digit: "1" });
  rows.push({ step: "calm check 1", ok: calm.ok, ms: calm.ms });

  const ask = await json("POST", "/ask", { elderId, question: "How was his week?", lang: "en" });
  rows.push({ step: "ask", ok: ask.ok, ms: ask.ms });

  const dictate = await json("POST", "/dictate", { audio: "AAAA", lang: "en", purpose: "ask" });
  rows.push({
    step: "dictate stub",
    ok: dictate.ok && dictate.data?.mode === "stub",
    ms: dictate.ms,
  });

  const weeklyGen = await json("POST", "/summaries/weekly/generate", { elderId });
  rows.push({
    step: "weekly generate",
    ok: weeklyGen.ok || weeklyGen.status === 401,
    ms: weeklyGen.ms,
    note: weeklyGen.ok ? "" : "needs admin token",
  });

  const weekly = await json("GET", `/summaries/weekly?elderId=${encodeURIComponent(elderId)}`);
  rows.push({
    step: "weekly get",
    ok: weekly.ok && weekly.data?.stats != null,
    ms: weekly.ms,
  });

  const wispr = health.data?.providers?.wispr;
  rows.push({
    step: "health wispr flags",
    ok: health.ok && typeof wispr?.configured === "boolean" && typeof wispr?.stub === "boolean",
    ms: 0,
  });

  printTable();
  const pass = rows.every((r) => r.ok);
  process.exit(pass ? 0 : 1);
}

function printTable() {
  const w = Math.max(12, ...rows.map((r) => r.step.length));
  console.log("\nCritical path (HTTP) — " + base);
  console.log("─".repeat(w + 24));
  for (const r of rows) {
    console.log(
      `${r.ok ? "PASS" : "FAIL"}  ${r.step.padEnd(w)}  ${String(r.ms).padStart(5)} ms  ${r.note ?? ""}`,
    );
  }
  console.log("─".repeat(w + 24));
  console.log(rows.every((r) => r.ok) ? "RESULT: PASS" : "RESULT: FAIL");
}

// Preserve session cookies from fetch (Node 18+ undici)
const origFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const res = await origFetch(input, init);
  const sc = res.headers.get("set-cookie");
  if (sc) {
    cookieHeader = sc
      .split(/,(?=[^;]+?=)/)
      .map((c) => c.split(";")[0].trim())
      .join("; ");
  }
  return res;
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});