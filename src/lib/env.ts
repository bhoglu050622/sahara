import { z } from "zod";
import { DEFAULT_SESSION_SECRET } from "@/lib/auth/constants";

export { DEFAULT_SESSION_SECRET };

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v.trim() === "" ? undefined : v.trim()));

const saharaEnvSchema = z.object({
  mode: z.enum(["demo", "live"]).default("demo"),

  SAHARA_SESSION_SECRET: optionalString,
  SAHARA_ADMIN_TOKEN: optionalString,
  SAHARA_ALLOWED_PHONES: optionalString,

  GATEWAY_PUBLIC_WSS_URL: optionalString,
  GATEWAY_INTERNAL_URL: optionalString,
  WEB_INTERNAL_URL: optionalString,
  STREAM_SIGNING_SECRET: optionalString,

  VOBIZ_AUTH_ID: optionalString,
  VOBIZ_AUTH_TOKEN: optionalString,
  VOBIZ_FROM_NUMBER: optionalString,

  EXOTEL_SID: optionalString,
  EXOTEL_API_KEY: optionalString,
  EXOTEL_API_TOKEN: optionalString,
  EXOTEL_CALLER_ID: optionalString,
  EXOTEL_APP_ID: optionalString,
  EXOTEL_SUBDOMAIN: optionalString,

  SARVAM_API_KEY: optionalString,
  SARVAM_STT_MODEL: optionalString,
  SARVAM_TTS_MODEL: optionalString,
  SARVAM_MAX_INR: optionalString,

  AZURE_SPEECH_KEY: optionalString,
  AZURE_SPEECH_REGION: optionalString,

  GEMINI_API_KEY: optionalString,
  GEMINI_MODEL: optionalString,
  GEMINI_SAFETY_TIMEOUT_MS: optionalString,

  META_WHATSAPP_TOKEN: optionalString,
  META_WHATSAPP_PHONE_NUMBER_ID: optionalString,
  META_WABA_ID: optionalString,
  META_APP_SECRET: optionalString,
  META_VERIFY_TOKEN: optionalString,
  META_GRAPH_VERSION: optionalString,

  KV_REST_API_URL: optionalString,
  KV_REST_API_TOKEN: optionalString,
  UPSTASH_REDIS_REST_URL: optionalString,
  UPSTASH_REDIS_REST_TOKEN: optionalString,
  SAHARA_REDIS_PREFIX: optionalString,

  WISPR_API_KEY: optionalString,
  DATABASE_URL: optionalString,
  SENTRY_DSN: optionalString,

  DATA_DIR: optionalString,
});

export type SaharaEnv = z.infer<typeof saharaEnvSchema>;
export type EnvSource = Record<string, string | undefined>;

function rawMode(source: EnvSource): "demo" | "live" {
  const v = (source.SAHARA_MODE ?? "").trim().toLowerCase();
  return v === "live" ? "live" : "demo";
}

/** Parse Sahara env from `process.env` or a test fixture. Never throws in demo mode. */
export function parseSaharaEnv(source: EnvSource = process.env): SaharaEnv {
  const mode = rawMode(source);
  const input = { mode, ...source };
  return saharaEnvSchema.parse(input);
}

let cached: SaharaEnv | undefined;

/** Lazily parsed env singleton for server code. */
export function getSaharaEnv(): SaharaEnv {
  if (!cached) cached = parseSaharaEnv();
  return cached;
}

/** Reset cached env (tests only). */
export function resetSaharaEnvCache(): void {
  cached = undefined;
}

/** Fail fast in live mode when the session secret is missing, weak, or the repo default. */
const DEFAULT_GEMINI_SAFETY_TIMEOUT_MS = 2500;

/** Clamp for raise-only safety LLM net (ms). */
export function getGeminiSafetyTimeoutMs(source: EnvSource = process.env): number {
  const raw = source.GEMINI_SAFETY_TIMEOUT_MS?.trim();
  if (!raw) return DEFAULT_GEMINI_SAFETY_TIMEOUT_MS;
  const n = Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_GEMINI_SAFETY_TIMEOUT_MS;
  return Math.min(6000, Math.max(500, Math.round(n)));
}

export function assertSaharaBootEnv(source: EnvSource = process.env): void {
  const mode = rawMode(source);
  const secret = source.SAHARA_SESSION_SECRET?.trim() ?? "";
  if (mode !== "live") return;

  if (!secret) {
    throw new Error(
      "SAHARA_MODE=live requires SAHARA_SESSION_SECRET (at least 32 characters). Refusing to start.",
    );
  }
  if (secret.length < 32) {
    throw new Error("SAHARA_SESSION_SECRET must be at least 32 characters in live mode. Refusing to start.");
  }
  if (secret === DEFAULT_SESSION_SECRET) {
    throw new Error(
      "SAHARA_SESSION_SECRET must not be the repository default in live mode. Generate a new secret on the host. Refusing to start.",
    );
  }
}