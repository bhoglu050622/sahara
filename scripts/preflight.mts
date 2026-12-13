#!/usr/bin/env npx tsx
/**
 * Pre-demo readiness: env keys, gateway, Sarvam, Vobiz, WhatsApp, clips, store.
 * Usage: npx tsx scripts/preflight.mts --target=local|live
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SESSION_SECRET } from "../src/lib/auth/constants";
import { parseSaharaEnv, type SaharaEnv } from "../src/lib/env";
import { computeDeepHealth } from "../src/lib/demo/deep-health";
import { probeGatewayHttp } from "../src/lib/demo/gateway-probe";
import type { DemoRung } from "../src/lib/demo-rung";

const args = process.argv.slice(2);
const targetArg = args.find((a) => a.startsWith("--target="))?.split("=")[1] ?? "local";
const target = targetArg === "live" ? "live" : "local";

type Check = { id: string; ok: boolean; detail: string; severity: "info" | "warn" | "fail" };

function has(v?: string): boolean {
  return Boolean(v?.trim());
}

async function sarvamBalance(key: string): Promise<Check> {
  if (!key) {
    return { id: "sarvam_balance", ok: false, severity: "warn", detail: "SARVAM_API_KEY missing — L0/L1 STT needs key or stub" };
  }
  try {
    const res = await fetch("https://api.sarvam.ai/v1/credits/balance", {
      headers: { "api-subscription-key": key },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return { id: "sarvam_balance", ok: false, severity: "warn", detail: `Sarvam balance HTTP ${res.status} (needs key verify)` };
    }
    const body = (await res.json().catch(() => ({}))) as { balance?: number };
    const bal = body.balance;
    const ok = typeof bal === "number" ? bal > 1 : true;
    return {
      id: "sarvam_balance",
      ok,
      severity: ok ? "info" : "warn",
      detail: typeof bal === "number" ? `Sarvam credits ≈ ₹${bal}` : "Sarvam balance reachable",
    };
  } catch (e) {
    return {
      id: "sarvam_balance",
      ok: false,
      severity: "warn",
      detail: `Sarvam balance check skipped: ${e instanceof Error ? e.message : e}`,
    };
  }
}

async function vobizReachability(env: SaharaEnv): Promise<Check> {
  if (!has(env.VOBIZ_AUTH_ID) || !has(env.VOBIZ_AUTH_TOKEN)) {
    return { id: "vobiz", ok: false, severity: "warn", detail: "Vobiz keys missing — L0 phone demo off (mock carrier only)" };
  }
  try {
    const auth = Buffer.from(`${env.VOBIZ_AUTH_ID}:${env.VOBIZ_AUTH_TOKEN}`).toString("base64");
    const res = await fetch("https://api.vobiz.ai/v1/account", {
      headers: { Authorization: `Basic ${auth}` },
      signal: AbortSignal.timeout(8000),
    });
    return {
      id: "vobiz",
      ok: res.status < 500,
      severity: res.ok ? "info" : "warn",
      detail: res.ok ? "Vobiz account endpoint reachable" : `Vobiz HTTP ${res.status} (needs key)`,
    };
  } catch (e) {
    return {
      id: "vobiz",
      ok: false,
      severity: "warn",
      detail: `Vobiz unreachable — using mock: ${e instanceof Error ? e.message : e}`,
    };
  }
}

async function whatsAppTemplate(env: SaharaEnv): Promise<Check> {
  const token = env.META_WHATSAPP_TOKEN;
  const phoneId = env.META_WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) {
    return { id: "whatsapp", ok: false, severity: "warn", detail: "META_WHATSAPP_* missing — inbox mock only" };
  }
  const ver = env.META_GRAPH_VERSION ?? "v21.0";
  try {
    const res = await fetch(`https://graph.facebook.com/${ver}/${phoneId}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    });
    return {
      id: "whatsapp",
      ok: res.ok,
      severity: res.ok ? "info" : "fail",
      detail: res.ok ? "Meta WhatsApp test number token valid" : `WhatsApp token HTTP ${res.status}`,
    };
  } catch (e) {
    return {
      id: "whatsapp",
      ok: false,
      severity: "warn",
      detail: `WhatsApp check failed: ${e instanceof Error ? e.message : e}`,
    };
  }
}

function clipCompleteness(): Check {
  const manifestPath = path.join(process.cwd(), "public/audio/manifest.json");
  if (!fs.existsSync(manifestPath)) {
    return { id: "clips", ok: false, severity: "fail", detail: "public/audio/manifest.json missing" };
  }
  const keys = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as string[];
  const hi = keys.filter((k) => k.startsWith("hi-")).length;
  const en = keys.filter((k) => k.startsWith("en-")).length;
  const ok = hi >= 40 && en >= 40;
  return {
    id: "clips",
    ok,
    severity: ok ? "info" : "warn",
    detail: ok ? `Hero clips cached (hi ${hi}, en ${en})` : `Low clip count hi ${hi} en ${en} — run render-clips`,
  };
}

function storeCheck(): Check {
  const dataDir = process.env.DATA_DIR?.trim();
  if (dataDir && fs.existsSync(dataDir)) {
    return { id: "store", ok: true, severity: "info", detail: `DATA_DIR writable at ${dataDir}` };
  }
  return { id: "store", ok: true, severity: "info", detail: "In-memory / default JSON store (demo)" };
}

async function wssTunnel(env: SaharaEnv): Promise<Check> {
  const wss = env.GATEWAY_PUBLIC_WSS_URL;
  if (!wss) {
    return {
      id: "gateway_wss",
      ok: false,
      severity: target === "live" ? "fail" : "warn",
      detail: "GATEWAY_PUBLIC_WSS_URL unset — no carrier/L1 WSS",
    };
  }
  return { id: "gateway_wss", ok: true, severity: "info", detail: `Public WSS configured (${wss.split("?")[0]})` };
}

async function main() {
  const env = parseSaharaEnv();
  const checks: Check[] = [];

  checks.push({
    id: "mode",
    ok: true,
    severity: "info",
    detail: `SAHARA_MODE=${env.mode}`,
  });

  if (target === "live" && env.mode !== "live") {
    checks.push({
      id: "live_mode",
      ok: false,
      severity: "fail",
      detail: "target=live but SAHARA_MODE is not live",
    });
  }

  const secret = env.SAHARA_SESSION_SECRET ?? "";
  if (target === "live") {
    if (!has(secret)) {
      checks.push({ id: "session_secret", ok: false, severity: "fail", detail: "SAHARA_SESSION_SECRET missing for live" });
    } else if (secret.length < 32) {
      checks.push({ id: "session_secret", ok: false, severity: "fail", detail: "SAHARA_SESSION_SECRET too short for live" });
    } else if (secret === DEFAULT_SESSION_SECRET) {
      checks.push({ id: "session_secret", ok: false, severity: "fail", detail: "SAHARA_SESSION_SECRET must not be the repo default in live" });
    } else {
      checks.push({ id: "session_secret", ok: true, severity: "info", detail: "Session secret set (length OK, not default)" });
    }
  } else {
    checks.push({
      id: "session_secret",
      ok: true,
      severity: "info",
      detail: has(secret) ? "Session secret set" : "Demo default secret (local only)",
    });
  }

  if (target === "live" && !has(env.SAHARA_ADMIN_TOKEN)) {
    checks.push({ id: "admin_token", ok: false, severity: "fail", detail: "SAHARA_ADMIN_TOKEN missing for live" });
  }
  if (target === "live" && !has(env.SAHARA_ALLOWED_PHONES)) {
    checks.push({ id: "allowed_phones", ok: false, severity: "fail", detail: "SAHARA_ALLOWED_PHONES missing for live" });
  }

  const internal = env.GATEWAY_INTERNAL_URL ?? "http://127.0.0.1:8080";
  const gwProbe = await probeGatewayHttp(internal);
  checks.push({
    id: "gateway_http",
    ok: gwProbe.ok || !env.GATEWAY_INTERNAL_URL,
    severity: gwProbe.ok ? "info" : "warn",
    detail: gwProbe.detail,
  });

  checks.push(await wssTunnel(env));
  checks.push(await sarvamBalance(env.SARVAM_API_KEY ?? ""));
  checks.push(await vobizReachability(env));
  checks.push(await whatsAppTemplate(env));
  checks.push(clipCompleteness());
  checks.push(storeCheck());

  checks.push({
    id: "gemini",
    ok: has(env.GEMINI_API_KEY),
    severity: "info",
    detail: has(env.GEMINI_API_KEY) ? `Gemini model ${env.GEMINI_MODEL ?? "default"}` : "GEMINI_API_KEY optional (summaries mock)",
  });

  const deep = computeDeepHealth({ gatewayOk: gwProbe.ok });
  const rung: DemoRung = deep.suggestedRung;
  const red = checks.some((c) => c.severity === "fail" && !c.ok);

  console.log(`\nSahara preflight · target=${target} · ${new Date().toISOString()}\n`);
  for (const c of checks) {
    const mark = c.ok ? "✓" : c.severity === "fail" ? "✗" : "○";
    console.log(`  ${mark} ${c.id}: ${c.detail}`);
  }
  console.log(`\nRecommended demo rung: L${rung}`);
  console.log(`Reason: ${deep.suggestedReason}`);
  if (red) {
    console.log("\nStatus: RED — fix failed checks before a live rung.");
    process.exit(1);
  }
  console.log("\nStatus: green (warnings may still limit rung).\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});