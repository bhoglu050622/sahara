import { createHash, scryptSync } from "node:crypto";

let warnedDevMaster = false;

const DEV_SALT = "sahara-v4-dev-vault-salt-do-not-use-in-production";

function parseKeyMaterial(raw: string): Buffer | null {
  const t = raw.trim();
  if (!t) return null;
  try {
    if (/^[0-9a-fA-F]{64}$/.test(t)) return Buffer.from(t, "hex");
    const b64 = Buffer.from(t, "base64");
    if (b64.length === 32) return b64;
  } catch {
    /* fall through */
  }
  return null;
}

/** 32-byte AES-256 key. Production Live mode requires ADMIN_MASTER_KEY. */
export function getMasterKey(): Buffer | null {
  const fromEnv = process.env.ADMIN_MASTER_KEY;
  const parsed = fromEnv ? parseKeyMaterial(fromEnv) : null;
  if (parsed) return parsed;

  if (process.env.NODE_ENV === "production") return null;

  if (!warnedDevMaster) {
    console.warn(
      "[sahara-v4] ADMIN_MASTER_KEY is unset; deriving a dev-only vault key. Set a 32-byte base64/hex key before production Live mode.",
    );
    warnedDevMaster = true;
  }
  return scryptSync(DEV_SALT, "sahara-v4-dev", 32);
}

export function masterKeyConfigured(): boolean {
  return Boolean(process.env.ADMIN_MASTER_KEY?.trim() && getMasterKey());
}