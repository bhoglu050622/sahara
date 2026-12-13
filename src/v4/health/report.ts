import fs from "node:fs";
import path from "node:path";
import type { ProviderId } from "@/v4/contracts";
import { DEV_ADMIN_PASSWORD_HASH } from "@/v4/server/admin-password";
import { masterKeyConfigured } from "@/v4/server/master-key";
import { vaultPublicMeta } from "@/v4/server/vault";

export type ProviderHealthSlice = {
  configured: boolean;
  source: "vault" | "env" | "none";
  status: "ready" | "missing";
};

export type V4HealthReport = {
  ok: boolean;
  checkedAt: string;
  runtime: {
    env: "production" | "development";
    vaultMasterKeyConfigured: boolean;
    sessionSecretConfigured: boolean;
    adminPasswordHashConfigured: boolean;
  };
  providers: {
    sarvam: ProviderHealthSlice;
    gemini: ProviderHealthSlice;
    muse: ProviderHealthSlice;
    telephony: ProviderHealthSlice;
    whatsapp: ProviderHealthSlice;
  };
  offlineAssets: {
    mediapipe: {
      poseModel: boolean;
      wasm: boolean;
      files: string[];
    };
    clips: {
      total: 14;
      hi: { pendingRerender: number };
      pa: { pendingRerender: number };
      pendingRerender: number;
      status: "rerendered-papa-ji" | "pending-sarvam-key";
    };
  };
};

const EXOTEL_ENV = ["EXOTEL_SID", "EXOTEL_API_KEY", "EXOTEL_API_TOKEN", "EXOTEL_CALLER_ID", "EXOTEL_APP_ID"] as const;
const VOBIZ_ENV = ["VOBIZ_AUTH_ID", "VOBIZ_AUTH_TOKEN", "VOBIZ_FROM_NUMBER"] as const;

const LEGACY_CLIP_IDS = [
  "gentle.user_stop",
  "greeting.open",
  "response.gate_skip_rest",
  "response.reschedule_half",
  "session.complete",
  "silence.are_you_there",
  "silence.goodbye",
] as const;

function envTrim(name: string, source: NodeJS.ProcessEnv = process.env): string {
  return (source[name] ?? "").trim();
}

function hasAllEnv(names: readonly string[], source: NodeJS.ProcessEnv = process.env): boolean {
  return names.every((n) => envTrim(n, source).length > 0);
}

export type HealthDeps = {
  cwd: string;
  env: NodeJS.ProcessEnv;
  vaultConfigured: (id: ProviderId) => boolean;
  now: () => Date;
};

const defaultDeps = (): HealthDeps => ({
  cwd: process.cwd(),
  env: process.env,
  vaultConfigured: (id) => vaultPublicMeta(id).configured,
  now: () => new Date(),
});

function sliceFromVaultOrEnv(
  vaultOk: boolean,
  envOk: boolean,
): ProviderHealthSlice {
  if (vaultOk) return { configured: true, source: "vault", status: "ready" };
  if (envOk) return { configured: true, source: "env", status: "ready" };
  return { configured: false, source: "none", status: "missing" };
}

function countLegacyInManifest(manifestPath: string): number {
  if (!fs.existsSync(manifestPath)) return LEGACY_CLIP_IDS.length;
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      entries?: Record<string, { legacyName?: boolean }>;
    };
    let n = 0;
    for (const id of LEGACY_CLIP_IDS) {
      if (manifest.entries?.[id]?.legacyName) n += 1;
    }
    return n;
  } catch {
    return LEGACY_CLIP_IDS.length;
  }
}

function listMediapipeFiles(cwd: string): { poseModel: boolean; wasm: boolean; files: string[] } {
  const root = path.join(cwd, "public/v4-media/mediapipe");
  const files: string[] = [];
  const walk = (dir: string, prefix: string) => {
    if (!fs.existsSync(dir)) return;
    for (const name of fs.readdirSync(dir)) {
      const rel = prefix ? `${prefix}/${name}` : name;
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) walk(full, rel);
      else files.push(rel);
    }
  };
  walk(root, "");
  files.sort();
  const poseModel = files.some((f) => f.includes("pose_landmarker") && f.endsWith(".task"));
  const wasm = files.some((f) => f.includes("wasm") && f.endsWith(".wasm"));
  return { poseModel, wasm, files };
}

function sessionSecretConfigured(env: NodeJS.ProcessEnv): boolean {
  if (envTrim("ADMIN_SESSION_SECRET", env)) return true;
  return env.NODE_ENV !== "production";
}

function adminPasswordConfigured(env: NodeJS.ProcessEnv): boolean {
  const hash = envTrim("ADMIN_PASSWORD_HASH", env);
  if (hash) {
    if (env.NODE_ENV === "production" && hash === DEV_ADMIN_PASSWORD_HASH) return false;
    return true;
  }
  return env.NODE_ENV !== "production";
}

export function buildHealthReport(deps: HealthDeps = defaultDeps()): V4HealthReport {
  const env = deps.env;
  const isProd = env.NODE_ENV === "production";

  const sarvam = sliceFromVaultOrEnv(
    deps.vaultConfigured("sarvam"),
    Boolean(envTrim("SARVAM_API_KEY", env)),
  );
  const gemini = sliceFromVaultOrEnv(
    deps.vaultConfigured("gemini"),
    Boolean(envTrim("GEMINI_API_KEY", env)),
  );
  const museEnv =
    Boolean(envTrim("MUSE_API_KEY", env)) &&
    Boolean(envTrim("MUSE_AGENT_ID", env)) &&
    Boolean(envTrim("MUSE_ENDPOINT", env));
  const muse = sliceFromVaultOrEnv(deps.vaultConfigured("muse"), museEnv);

  const telephonyVault = deps.vaultConfigured("exotel") || deps.vaultConfigured("vobiz");
  const telephonyEnv = hasAllEnv(EXOTEL_ENV, env) || hasAllEnv(VOBIZ_ENV, env);
  const telephony = sliceFromVaultOrEnv(telephonyVault, telephonyEnv);

  const whatsappEnv =
    (Boolean(envTrim("META_WHATSAPP_TOKEN", env)) && Boolean(envTrim("META_WHATSAPP_PHONE_NUMBER_ID", env))) ||
    (Boolean(envTrim("TWILIO_ACCOUNT_SID", env)) &&
      Boolean(envTrim("TWILIO_AUTH_TOKEN", env)) &&
      Boolean(envTrim("TWILIO_WHATSAPP_FROM", env)));
  const whatsapp = sliceFromVaultOrEnv(deps.vaultConfigured("whatsapp"), whatsappEnv);

  const hiPending = countLegacyInManifest(path.join(deps.cwd, "public/clips/hi/manifest.json"));
  const paPending = countLegacyInManifest(path.join(deps.cwd, "public/clips/pa/manifest.json"));
  const pendingRerender = hiPending + paPending;
  const clipsStatus: V4HealthReport["offlineAssets"]["clips"]["status"] =
    pendingRerender === 0 ? "rerendered-papa-ji" : "pending-sarvam-key";

  const mediapipe = listMediapipeFiles(deps.cwd);

  const runtimeOk =
    (!isProd || masterKeyConfigured()) &&
    sessionSecretConfigured(env) &&
    adminPasswordConfigured(env);

  const assetsOk = mediapipe.poseModel && mediapipe.wasm;

  return {
    ok: runtimeOk && assetsOk,
    checkedAt: deps.now().toISOString(),
    runtime: {
      env: isProd ? "production" : "development",
      vaultMasterKeyConfigured: masterKeyConfigured(),
      sessionSecretConfigured: sessionSecretConfigured(env),
      adminPasswordHashConfigured: adminPasswordConfigured(env),
    },
    providers: { sarvam, gemini, muse, telephony, whatsapp },
    offlineAssets: {
      mediapipe,
      clips: {
        total: 14,
        hi: { pendingRerender: hiPending },
        pa: { pendingRerender: paPending },
        pendingRerender,
        status: clipsStatus,
      },
    },
  };
}

/** Ensure report JSON never leaks env secret values (used in tests). */
export function assertHealthReportHasNoSecrets(report: V4HealthReport, secrets: string[]): void {
  const json = JSON.stringify(report);
  for (const secret of secrets) {
    if (secret.length >= 4 && json.includes(secret)) {
      throw new Error("health_report_secret_leak");
    }
  }
}

export const buildV4HealthReport = buildHealthReport;