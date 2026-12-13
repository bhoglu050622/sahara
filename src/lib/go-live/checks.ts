import { assertSaharaBootEnv, DEFAULT_SESSION_SECRET, parseSaharaEnv, type EnvSource } from "@/lib/env";
import { SECURITY_HEADERS } from "@/lib/server/security-headers";

export type GoLiveCheck = {
  id: string;
  ok: boolean;
  detail: string;
  severity: "info" | "warn" | "fail";
};

export type HealthBody = {
  status?: string;
  mode?: string;
  providers?: { kind: string; provider: string; demo: boolean }[];
};

const trimmed = (v?: string) => (v?.trim() ? "set" : "missing");

/** Keys Aman must configure on Vercel/Railway before a live deploy (names only — never log values). */
export const LIVE_DEPLOY_ENV_NAMES = [
  "SAHARA_MODE",
  "SAHARA_SESSION_SECRET",
  "SAHARA_ADMIN_TOKEN",
  "SAHARA_ALLOWED_PHONES",
  "GATEWAY_PUBLIC_WSS_URL",
  "GATEWAY_INTERNAL_URL",
  "WEB_INTERNAL_URL",
  "STREAM_SIGNING_SECRET",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "SAHARA_REDIS_PREFIX",
] as const;

export const PROVIDER_OPTIONAL_ENV = {
  vobiz: ["VOBIZ_AUTH_ID", "VOBIZ_AUTH_TOKEN", "VOBIZ_FROM_NUMBER"],
  exotel: ["EXOTEL_SID", "EXOTEL_API_KEY", "EXOTEL_API_TOKEN", "EXOTEL_CALLER_ID", "EXOTEL_APP_ID"],
  azure: ["AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION"],
  whatsapp: ["META_WHATSAPP_TOKEN", "META_WHATSAPP_PHONE_NUMBER_ID"],
  sarvam: ["SARVAM_API_KEY"],
  gemini: ["GEMINI_API_KEY"],
} as const;

function hasRedisPair(source: EnvSource): boolean {
  const upstash = Boolean(source.UPSTASH_REDIS_REST_URL?.trim() && source.UPSTASH_REDIS_REST_TOKEN?.trim());
  const kv = Boolean(source.KV_REST_API_URL?.trim() && source.KV_REST_API_TOKEN?.trim());
  return upstash || kv;
}

export function checkLiveEnvNames(source: EnvSource = process.env): GoLiveCheck[] {
  const checks: GoLiveCheck[] = [];
  for (const name of LIVE_DEPLOY_ENV_NAMES) {
    if (name === "KV_REST_API_URL" || name === "KV_REST_API_TOKEN") continue;
    if (name === "UPSTASH_REDIS_REST_URL" || name === "UPSTASH_REDIS_REST_TOKEN") continue;
    const present = trimmed(source[name]);
    const required = name !== "SAHARA_REDIS_PREFIX";
    checks.push({
      id: `env_${name}`,
      ok: present === "set" || !required,
      severity: present === "set" ? "info" : required ? "warn" : "info",
      detail: `${name}: ${present}`,
    });
  }
  const redisOk = hasRedisPair(source);
  checks.push({
    id: "env_redis",
    ok: redisOk,
    severity: redisOk ? "info" : "warn",
    detail: redisOk ? "Redis (KV or Upstash REST): configured" : "Redis pair missing — OTP/ratelimit use memory fallback",
  });
  return checks;
}

export function checkLiveBootGuard(source: EnvSource): GoLiveCheck {
  try {
    assertSaharaBootEnv(source);
    if (rawMode(source) !== "live") {
      return {
        id: "boot_guard_live",
        ok: true,
        severity: "info",
        detail: "SAHARA_MODE is not live — boot guard not required for this process",
      };
    }
    return {
      id: "boot_guard_live",
      ok: true,
      severity: "info",
      detail: "Live boot guard accepts the configured session secret",
    };
  } catch (e) {
    return {
      id: "boot_guard_live",
      ok: false,
      severity: "fail",
      detail: e instanceof Error ? e.message : String(e),
    };
  }
}

export function checkBootGuardRejectsDefault(): GoLiveCheck {
  try {
    assertSaharaBootEnv({
      SAHARA_MODE: "live",
      SAHARA_SESSION_SECRET: DEFAULT_SESSION_SECRET,
    });
    return {
      id: "boot_guard_default_secret",
      ok: false,
      severity: "fail",
      detail: "Live mode incorrectly accepted the repository default session secret",
    };
  } catch {
    return {
      id: "boot_guard_default_secret",
      ok: true,
      severity: "info",
      detail: "Live mode refuses the repository default session secret",
    };
  }
}

function hasAllKeys(source: EnvSource, names: readonly string[]): boolean {
  return names.every((k) => Boolean(source[k]?.trim()));
}

/** Static expectation: missing vendor keys should not block demo; runtime verified via /api/health. */
export function checkProviderMocksWhenKeysMissing(source: EnvSource = process.env): GoLiveCheck[] {
  const env = parseSaharaEnv(source);
  const vobizMissing = !hasAllKeys(source, PROVIDER_OPTIONAL_ENV.vobiz);
  const waMissing = !hasAllKeys(source, PROVIDER_OPTIONAL_ENV.whatsapp);
  return [
    {
      id: "provider_telephony",
      ok: true,
      severity: vobizMissing ? "warn" : "info",
      detail: vobizMissing
        ? "Vobiz keys missing — telephony should stay mock until keys are set (needs key)"
        : "Vobiz env vars present — outbound calls possible when GO",
    },
    {
      id: "provider_whatsapp",
      ok: true,
      severity: waMissing ? "warn" : "info",
      detail: waMissing
        ? "Meta WhatsApp keys missing — inbox uses mock until WP-17 keys (needs key)"
        : "Meta WhatsApp env vars present",
    },
    {
      id: "mode_switch",
      ok: true,
      severity: "info",
      detail: `SAHARA_MODE=${env.mode}`,
    },
  ];
}

export function checkHealthProvidersUseMockWhenKeysMissing(
  body: HealthBody,
  source: EnvSource = process.env,
): GoLiveCheck[] {
  const vobizMissing = !hasAllKeys(source, PROVIDER_OPTIONAL_ENV.vobiz);
  const waMissing = !hasAllKeys(source, PROVIDER_OPTIONAL_ENV.whatsapp);
  const checks: GoLiveCheck[] = [];
  const tel = body.providers?.find((p) => p.kind === "telephony");
  const wa = body.providers?.find((p) => p.kind === "whatsapp");
  if (vobizMissing && tel) {
    checks.push({
      id: "runtime_telephony_mock",
      ok: tel.provider === "mock" && tel.demo === true,
      severity: tel.provider === "mock" ? "info" : "fail",
      detail: `Runtime telephony: ${tel.provider} demo=${tel.demo}`,
    });
  }
  if (waMissing && wa) {
    checks.push({
      id: "runtime_whatsapp_mock",
      ok: wa.provider === "mock" && wa.demo === true,
      severity: wa.provider === "mock" ? "info" : "fail",
      detail: `Runtime WhatsApp: ${wa.provider} demo=${wa.demo}`,
    });
  }
  return checks;
}

function rawMode(source: EnvSource): "demo" | "live" {
  const v = (source.SAHARA_MODE ?? "").trim().toLowerCase();
  return v === "live" ? "live" : "demo";
}

const REQUIRED_HEADER_KEYS = [
  "content-security-policy",
  "strict-transport-security",
  "x-frame-options",
  "referrer-policy",
  "permissions-policy",
];

export function checkHttpSecurityHeaders(headers: Headers): GoLiveCheck {
  const missing = REQUIRED_HEADER_KEYS.filter((k) => !headers.get(k));
  const csp = headers.get("content-security-policy") ?? "";
  const frameOk = csp.includes("frame-ancestors 'none'") || (headers.get("x-frame-options") ?? "").toUpperCase() === "DENY";
  const ok = missing.length === 0 && frameOk;
  return {
    id: "security_headers",
    ok,
    severity: ok ? "info" : "fail",
    detail: ok
      ? `Security headers present (${SECURITY_HEADERS.length} configured in next.config)`
      : `Missing or weak headers: ${missing.join(", ") || "frame-ancestors"}`,
  };
}

export function checkHealthPayload(body: HealthBody): GoLiveCheck[] {
  const checks: GoLiveCheck[] = [];
  checks.push({
    id: "health_status",
    ok: body.status === "ok",
    severity: body.status === "ok" ? "info" : "fail",
    detail: `health.status=${body.status ?? "unknown"}`,
  });
  if (body.providers) {
    for (const p of body.providers) {
      if (p.kind === "telephony" || p.kind === "whatsapp") {
        checks.push({
          id: `health_provider_${p.kind}`,
          ok: true,
          severity: "info",
          detail: `${p.kind}: ${p.provider}${p.demo ? " (demo/mock)" : ""}`,
        });
      }
    }
  }
  return checks;
}

export function missingProviderKeysForGoLive(source: EnvSource = process.env): string[] {
  const missing: string[] = [];
  for (const group of Object.values(PROVIDER_OPTIONAL_ENV)) {
    for (const key of group) {
      if (!source[key]?.trim()) missing.push(key);
    }
  }
  return [...new Set(missing)];
}