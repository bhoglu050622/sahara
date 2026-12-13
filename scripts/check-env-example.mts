/**
 * Ensures .env.example documents every key from PLAN.md §3.5.
 * Run: npx tsx scripts/check-env-example.mts
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const EXAMPLE_PATH = path.join(ROOT, ".env.example");

/** Canonical keys from docs/plan/PLAN.md §3.5 */
export const PLAN_ENV_KEYS = [
  "SAHARA_MODE",
  "SAHARA_SESSION_SECRET",
  "SAHARA_ADMIN_TOKEN",
  "SAHARA_ALLOWED_PHONES",
  "GATEWAY_PUBLIC_WSS_URL",
  "GATEWAY_INTERNAL_URL",
  "WEB_INTERNAL_URL",
  "STREAM_SIGNING_SECRET",
  "VOBIZ_AUTH_ID",
  "VOBIZ_AUTH_TOKEN",
  "VOBIZ_FROM_NUMBER",
  "EXOTEL_SID",
  "EXOTEL_API_KEY",
  "EXOTEL_API_TOKEN",
  "EXOTEL_CALLER_ID",
  "EXOTEL_APP_ID",
  "EXOTEL_SUBDOMAIN",
  "SARVAM_API_KEY",
  "SARVAM_STT_MODEL",
  "SARVAM_TTS_MODEL",
  "SARVAM_MAX_INR",
  "AZURE_SPEECH_KEY",
  "AZURE_SPEECH_REGION",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
  "GEMINI_SAFETY_TIMEOUT_MS",
  "META_WHATSAPP_TOKEN",
  "META_WHATSAPP_PHONE_NUMBER_ID",
  "META_WABA_ID",
  "META_APP_SECRET",
  "META_VERIFY_TOKEN",
  "META_GRAPH_VERSION",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "SAHARA_REDIS_PREFIX",
  "WISPR_API_KEY",
  "DATABASE_URL",
  "SENTRY_DSN",
] as const;

function main(): void {
  const text = fs.readFileSync(EXAMPLE_PATH, "utf8");
  const missing: string[] = [];

  for (const key of PLAN_ENV_KEYS) {
    const pattern = new RegExp(`^#?\\s*${key}=`, "m");
    if (!pattern.test(text)) missing.push(key);
  }

  if (missing.length > 0) {
    console.error(".env.example is missing PLAN §3.5 keys:");
    for (const key of missing) console.error(`  - ${key}`);
    process.exit(1);
  }

  console.log(`.env.example lists all ${PLAN_ENV_KEYS.length} PLAN §3.5 keys`);
}

main();