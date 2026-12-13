import type { Elder, StoreData } from "@/lib/types";
import { canPlaceScheduledCall } from "@/lib/server/consent";

export type PlaceCallFn = (elder: Elder) => Promise<{ placed: boolean }>;

export interface SchedulerTickResult {
  placed: { elderId: string }[];
  skipped: { elderId: string; reason: string }[];
}

/** True when local IST clock is within the elder's scheduled minute (HH:MM). */
export function isCallDue(elder: Elder, now: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .formatToParts(now)
    .reduce(
      (acc, p) => {
        if (p.type === "hour" || p.type === "minute") acc[p.type] = p.value;
        return acc;
      },
      {} as { hour?: string; minute?: string },
    );
  const hm = `${parts.hour ?? "00"}:${parts.minute ?? "00"}`;
  return hm === elder.callTime;
}

/**
 * Demo scheduler tick: would place one outbound call per due elder.
 * Refuses when the consent ledger has no active agreement (WP-07).
 */
export async function schedulerTick(
  store: StoreData,
  opts: { now?: Date; placeCall?: PlaceCallFn; dueOnly?: (elder: Elder, now: Date) => boolean } = {},
): Promise<SchedulerTickResult> {
  const now = opts.now ?? new Date();
  const due = opts.dueOnly ?? isCallDue;
  const place = opts.placeCall ?? (async () => ({ placed: true }));
  const records = store.consents ?? [];
  const placed: SchedulerTickResult["placed"] = [];
  const skipped: SchedulerTickResult["skipped"] = [];

  for (const elder of store.elders) {
    if (!due(elder, now)) continue;
    if (!canPlaceScheduledCall(elder.id, records)) {
      skipped.push({ elderId: elder.id, reason: "no_active_consent" });
      continue;
    }
    await place(elder);
    placed.push({ elderId: elder.id });
  }
  return { placed, skipped };
}