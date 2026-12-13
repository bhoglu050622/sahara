// OWNER: Track A. Signatures are a contract; internals may be replaced (keep exports).
import type { Mode, ModeStatus, ProviderId, KillSwitchId } from "@/v4/contracts";
import { PROVIDER_IDS, KILL_SWITCH_IDS } from "@/v4/contracts";
import { readSettings, rollSpendDayIfNeeded } from "@/v4/server/settings";

/** Synchronous global mode (env + persisted settings). */
export function getModeSync(): Mode {
  try {
    const s = readSettings();
    return s.mode;
  } catch {
    return process.env.SAHARA_MODE === "live" ? "live" : "demo";
  }
}

export async function getModeStatus(): Promise<ModeStatus> {
  const settings = rollSpendDayIfNeeded(readSettings());
  return {
    mode: settings.mode,
    providers: settings.providerModes,
    killSwitches: settings.killSwitches,
  };
}

export async function isKilled(id: KillSwitchId): Promise<boolean> {
  return (await getModeStatus()).killSwitches[id];
}

export async function getProviderMode(id: ProviderId): Promise<Mode> {
  return (await getModeStatus()).providers[id];
}