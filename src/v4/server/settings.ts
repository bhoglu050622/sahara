import "server-only";
import fs from "node:fs";
import {
  KILL_SWITCH_IDS,
  PROVIDER_IDS,
  type KillSwitchId,
  type Mode,
  type ProviderId,
} from "@/v4/contracts";
import { settingsPath } from "./paths";

export interface SpendCap {
  dailyUnits: number;
  usedToday: number;
  dayKey: string;
}

export interface V4Settings {
  mode: Mode;
  providerModes: Record<ProviderId, Mode>;
  killSwitches: Record<KillSwitchId, boolean>;
  allowedPhones: string[];
  spendCaps: Record<ProviderId, SpendCap>;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function defaultSettings(): V4Settings {
  const envMode = process.env.SAHARA_MODE === "live" ? "live" : "demo";
  return {
    mode: envMode,
    providerModes: Object.fromEntries(PROVIDER_IDS.map((p) => [p, envMode])) as Record<ProviderId, Mode>,
    killSwitches: Object.fromEntries(KILL_SWITCH_IDS.map((k) => [k, false])) as Record<KillSwitchId, boolean>,
    allowedPhones: parseAllowedPhonesEnv(),
    spendCaps: Object.fromEntries(
      PROVIDER_IDS.map((p) => [p, { dailyUnits: 10_000, usedToday: 0, dayKey: todayKey() }]),
    ) as Record<ProviderId, SpendCap>,
  };
}

function parseAllowedPhonesEnv(): string[] {
  const raw = process.env.SAHARA_ALLOWED_PHONES?.trim();
  if (!raw) return [];
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

function normalizeSpendCaps(
  caps: Partial<Record<ProviderId, Partial<SpendCap>>> | undefined,
  base: V4Settings,
): Record<ProviderId, SpendCap> {
  const out = { ...base.spendCaps };
  for (const id of PROVIDER_IDS) {
    const c = caps?.[id];
    if (!c) continue;
    out[id] = {
      dailyUnits: typeof c.dailyUnits === "number" ? c.dailyUnits : out[id].dailyUnits,
      usedToday: out[id].usedToday,
      dayKey: out[id].dayKey,
    };
  }
  return out;
}

export function readSettings(): V4Settings {
  const p = settingsPath();
  if (!fs.existsSync(p)) return defaultSettings();
  try {
    const parsed = JSON.parse(fs.readFileSync(p, "utf8")) as Partial<V4Settings>;
    const base = defaultSettings();
    return {
      mode: parsed.mode === "live" ? "live" : parsed.mode === "demo" ? "demo" : base.mode,
      providerModes: { ...base.providerModes, ...(parsed.providerModes ?? {}) },
      killSwitches: { ...base.killSwitches, ...(parsed.killSwitches ?? {}) },
      allowedPhones: Array.isArray(parsed.allowedPhones) ? parsed.allowedPhones : base.allowedPhones,
      spendCaps: normalizeSpendCaps(parsed.spendCaps, base),
    };
  } catch {
    return defaultSettings();
  }
}

export function writeSettings(patch: Partial<V4Settings>): V4Settings {
  const cur = readSettings();
  const next: V4Settings = {
    ...cur,
    ...patch,
    providerModes: { ...cur.providerModes, ...(patch.providerModes ?? {}) },
    killSwitches: { ...cur.killSwitches, ...(patch.killSwitches ?? {}) },
    allowedPhones: patch.allowedPhones ?? cur.allowedPhones,
    spendCaps: normalizeSpendCaps(patch.spendCaps, cur),
  };
  fs.writeFileSync(settingsPath(), `${JSON.stringify(next, null, 2)}\n`);
  return next;
}

export function rollSpendDayIfNeeded(settings: V4Settings): V4Settings {
  const dk = todayKey();
  let changed = false;
  const spendCaps = { ...settings.spendCaps };
  for (const id of PROVIDER_IDS) {
    if (spendCaps[id].dayKey !== dk) {
      spendCaps[id] = { ...spendCaps[id], usedToday: 0, dayKey: dk };
      changed = true;
    }
  }
  return changed ? { ...settings, spendCaps } : settings;
}

export function reserveSpendUnits(id: ProviderId, units: number): boolean {
  let settings = rollSpendDayIfNeeded(readSettings());
  const cap = settings.spendCaps[id];
  if (settings.killSwitches.calls && (id === "exotel" || id === "vobiz")) return false;
  if (settings.killSwitches.tts && id === "sarvam") return false;
  if (settings.killSwitches.video && id === "muse") return false;
  if (settings.killSwitches.whatsapp && id === "whatsapp") return false;
  if (cap.usedToday + units > cap.dailyUnits) return false;
  cap.usedToday += units;
  settings = { ...settings, spendCaps: { ...settings.spendCaps, [id]: cap } };
  writeSettings(settings);
  return true;
}