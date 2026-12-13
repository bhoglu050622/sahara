#!/usr/bin/env node
// Seeds the Twilio WhatsApp Sandbox credentials into the encrypted /admin vault, sets the whatsapp
// provider to live, then runs the read-only Test Connection probe. Sends NO WhatsApp message.
//
//   node scripts/v4/seed-twilio-whatsapp.mjs            (defaults below)
//
// Reads  ~/sahara-local/.secrets/twilio.env  (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM,
//        optional TWILIO_WHATSAPP_DEFAULT_TO) and ~/sahara-local/sahara-v4-ADMIN-PASSWORD.txt.
// Never prints the auth token or admin password.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.SAHARA_BASE_URL || "http://localhost:3100";
const root = path.join(os.homedir(), "sahara-local");
const envFile = process.env.TWILIO_ENV_FILE || path.join(root, ".secrets", "twilio.env");
const pwFile = process.env.ADMIN_PASSWORD_FILE || path.join(root, "sahara-v4-ADMIN-PASSWORD.txt");

function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

const t = parseEnv(fs.readFileSync(envFile, "utf8"));
for (const k of ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_WHATSAPP_FROM"]) {
  if (!t[k]) throw new Error("missing " + k + " in " + envFile);
}
const pwText = fs.readFileSync(pwFile, "utf8").trim();
const password = pwText.includes(": ") ? pwText.split(": ").pop().trim() : pwText;

const hdr = { "Content-Type": "application/json", Origin: BASE };
const jar = {};
function absorb(res) {
  for (const c of res.headers.getSetCookie?.() ?? []) {
    const [kv] = c.split(";");
    const i = kv.indexOf("=");
    jar[kv.slice(0, i)] = kv.slice(i + 1);
  }
}
const cookie = () => Object.entries(jar).map(([k, v]) => k + "=" + v).join("; ");

const login = await fetch(BASE + "/api/admin/login", { method: "POST", headers: hdr, body: JSON.stringify({ password, totp: process.env.ADMIN_TOTP || undefined }) });
absorb(login);
const loginBody = await login.json().catch(() => ({}));
if (!login.ok) throw new Error("admin login failed: HTTP " + login.status);
const csrf = loginBody.csrfToken || jar.sahara_csrf;
const mut = { ...hdr, Cookie: cookie(), "x-sahara-csrf": csrf };

const fields = {
  accountSid: t.TWILIO_ACCOUNT_SID,
  authToken: t.TWILIO_AUTH_TOKEN,
  fromNumber: t.TWILIO_WHATSAPP_FROM.startsWith("whatsapp:") ? t.TWILIO_WHATSAPP_FROM : "whatsapp:" + t.TWILIO_WHATSAPP_FROM,
  ...(t.TWILIO_WHATSAPP_DEFAULT_TO ? { defaultRecipient: t.TWILIO_WHATSAPP_DEFAULT_TO } : {}),
};
const put = await fetch(BASE + "/api/admin/providers", { method: "PUT", headers: mut, body: JSON.stringify({ id: "whatsapp", fields }) });
console.log("vault PUT whatsapp:", put.status);
if (!put.ok) process.exit(1);

const mode = await fetch(BASE + "/api/admin/settings", { method: "PUT", headers: mut, body: JSON.stringify({ providerModes: { whatsapp: "live" } }) });
console.log("provider mode whatsapp=live:", mode.status);

const test = await fetch(BASE + "/api/admin/providers/test", { method: "POST", headers: mut, body: JSON.stringify({ id: "whatsapp" }) });
const result = await test.json().catch(() => ({}));
console.log("Test Connection:", test.status, JSON.stringify({ ok: result.ok, latencyMs: result.latencyMs, message: result.message }));
process.exit(test.ok && result.ok ? 0 : 1);
