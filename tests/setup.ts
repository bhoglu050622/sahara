import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Every test worker gets its own throwaway data dir, so no test can ever read or write
// the dev server's ./data/sahara.json. Tests that need a fixed store set DATA_DIR themselves.
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-vitest-"));
delete (globalThis as { __saharaStore?: unknown }).__saharaStore;

// Hermetic tests: never inherit the operator's live phone-call settings or real provider
// keys from .env.local (they flip SAHARA_MODE=live and could spend money).
for (const k of [
  "SAHARA_MODE",
  "SAHARA_ALLOWED_PHONES",
  "SAHARA_VOBIZ_FINALE_GO",
  "VOBIZ_AUTH_ID",
  "VOBIZ_AUTH_TOKEN",
  "VOBIZ_FROM_NUMBER",
  "GATEWAY_PUBLIC_WSS_URL",
  "SAHARA_WEB_URL",
  "SAHARA_ADMIN_TOKEN",
  "STREAM_SIGNING_SECRET",
  "SAHARA_SESSION_SECRET",
  "SARVAM_API_KEY",
  "GEMINI_API_KEY",
  "TWILIO_ACCOUNT_SID",
  "TWILIO_AUTH_TOKEN",
  "TWILIO_WHATSAPP_FROM",
  "TWILIO_WHATSAPP_DEFAULT_TO",
]) {
  delete process.env[k];
}
