import fs from "node:fs";
import path from "node:path";

export function dataRoot(): string {
  const root = process.env.DATA_DIR?.trim() || path.join(process.cwd(), "data");
  return path.resolve(root);
}

export function v4Dir(): string {
  const dir = path.join(dataRoot(), "v4");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function vaultPath(): string {
  return path.join(v4Dir(), "vault.json");
}

export function settingsPath(): string {
  return path.join(v4Dir(), "settings.json");
}

export function demoStorePath(): string {
  return path.join(v4Dir(), "demo-store.json");
}