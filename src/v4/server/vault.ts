import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import fs from "node:fs";
import type { ProviderConfigMap, ProviderId } from "@/v4/contracts";
import { getMasterKey } from "./master-key";
import { vaultPath } from "./paths";

export interface VaultEntryMeta {
  iv: string;
  tag: string;
  ct: string;
  last4: string;
  updatedAt: string;
}

interface VaultFile {
  version: 1;
  alg: "aes-256-gcm";
  entries: Partial<Record<ProviderId, VaultEntryMeta>>;
}

function readVaultFile(): VaultFile {
  const p = vaultPath();
  if (!fs.existsSync(p)) {
    return { version: 1, alg: "aes-256-gcm", entries: {} };
  }
  try {
    return JSON.parse(fs.readFileSync(p, "utf8")) as VaultFile;
  } catch {
    return { version: 1, alg: "aes-256-gcm", entries: {} };
  }
}

function writeVaultFile(data: VaultFile): void {
  fs.writeFileSync(vaultPath(), `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
}

function secretLast4(obj: Record<string, string>): string {
  const parts: string[] = [];
  for (const v of Object.values(obj)) {
    if (typeof v === "string" && v.length >= 4) parts.push(v.slice(-4));
  }
  return parts[0]?.slice(-4) ?? "****";
}

function flattenSecrets(config: ProviderConfigMap[ProviderId]): Record<string, string> {
  return config as unknown as Record<string, string>;
}

export function vaultPublicMeta(id: ProviderId): { configured: boolean; last4: string | null; updatedAt: string | null } {
  const entry = readVaultFile().entries[id];
  if (!entry) return { configured: false, last4: null, updatedAt: null };
  return { configured: true, last4: entry.last4, updatedAt: entry.updatedAt };
}

export function encryptProviderConfig<P extends ProviderId>(
  id: P,
  config: ProviderConfigMap[P],
): { last4: string; updatedAt: string } {
  const key = getMasterKey();
  if (!key) throw new Error("vault_key_missing");

  const iv = randomBytes(12);
  const plaintext = JSON.stringify(config);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(id, "utf8"));
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  const last4 = secretLast4(flattenSecrets(config as ProviderConfigMap[ProviderId]));
  const updatedAt = new Date().toISOString();
  const file = readVaultFile();
  file.entries[id] = {
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ct: ct.toString("base64"),
    last4,
    updatedAt,
  };
  writeVaultFile(file);
  return { last4, updatedAt };
}

export function decryptProviderConfig<P extends ProviderId>(id: P): ProviderConfigMap[P] | null {
  const key = getMasterKey();
  if (!key) return null;
  const entry = readVaultFile().entries[id];
  if (!entry) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(entry.iv, "base64"));
    decipher.setAAD(Buffer.from(id, "utf8"));
    decipher.setAuthTag(Buffer.from(entry.tag, "base64"));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(entry.ct, "base64")),
      decipher.final(),
    ]).toString("utf8");
    return JSON.parse(plain) as ProviderConfigMap[P];
  } catch {
    return null;
  }
}

export function deleteProviderConfig(id: ProviderId): void {
  const file = readVaultFile();
  delete file.entries[id];
  writeVaultFile(file);
}

/** Round-trip for tests without touching disk. */
export function vaultEncryptDecryptRoundTrip<P extends ProviderId>(
  id: P,
  config: ProviderConfigMap[P],
  key: Buffer,
): ProviderConfigMap[P] {
  const iv = randomBytes(12);
  const plaintext = JSON.stringify(config);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(id, "utf8"));
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(Buffer.from(id, "utf8"));
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
  return JSON.parse(plain) as ProviderConfigMap[P];
}