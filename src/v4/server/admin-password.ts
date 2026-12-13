import { randomBytes, scryptSync } from "node:crypto";

export const DEV_ADMIN_PASSWORD = "sahara-admin-dev-only";

export function encodeScryptPassword(password: string, salt?: Buffer): string {
  const s = salt ?? randomBytes(16);
  const N = 16384;
  const r = 8;
  const p = 1;
  const hash = scryptSync(password, s, 32, { N, r, p });
  return `scrypt$${N}$${r}$${p}$${s.toString("base64")}$${hash.toString("base64")}`;
}

/** Stable dev hash for `.env.example` documentation and tests. */
export const DEV_ADMIN_PASSWORD_HASH = encodeScryptPassword(
  DEV_ADMIN_PASSWORD,
  Buffer.from("sahara-dev-salt"),
);