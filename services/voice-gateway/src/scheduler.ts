import { schedulerTick } from "@/lib/server/call-scheduler";
import { processVobizDueRetries } from "@/lib/server/vobiz/webhook";
import { placeVobizOutboundCall, vobizConfigured } from "@/lib/server/vobiz/client";
import { isAllowedPhone } from "@/lib/server/allowed-phones";
import { readStore } from "@/lib/server/store";
import { toE164 } from "@/lib/phone";
import type { Elder } from "@/lib/types";

/**
 * Gateway cron tick: scheduled outbound for allow-listed elders only (L0).
 * Requires shared DATA_DIR / Redis with the web app.
 */
export async function gatewaySchedulerTick(now = new Date()): Promise<{
  placed: string[];
  skipped: string[];
  retries: string[];
}> {
  if (!vobizConfigured()) {
    return { placed: [], skipped: ["vobiz_not_configured"], retries: [] };
  }

  const retry = await processVobizDueRetries(now);
  const store = readStore();
  const result = await schedulerTick(store, {
    now,
    placeCall: async (elder: Elder) => {
      const phone = toE164(elder.phone);
      if (!isAllowedPhone(phone)) {
        return { placed: false };
      }
      const r = await placeVobizOutboundCall(elder);
      return { placed: r.ok };
    },
  });

  return {
    placed: result.placed.map((p) => p.elderId),
    skipped: result.skipped.map((s) => `${s.elderId}:${s.reason}`),
    retries: retry.retried,
  };
}