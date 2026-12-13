import "server-only";
import { readStore, updateStore } from "@/lib/server/store";
import { DEMO_IDS } from "@/lib/server/seed";
import type { Elder } from "@/lib/types";
import {
  DEFAULT_WHATSAPP_SCHEDULE,
  type AnalyzedCarePlan,
  type CarePlanRecord,
  type CarePlanWhatsAppSchedule,
} from "./types";

function resolvePrimaryElder(elders: Elder[], elderId?: string): Elder | undefined {
  if (elderId) {
    const match = elders.find((e) => e.id === elderId);
    if (match) return match;
  }
  return elders.find((e) => e.id === DEMO_IDS.elder) ?? elders[0];
}

export function getActiveCarePlan(elderId?: string): {
  elderId: string | null;
  carePlan: CarePlanRecord | null;
  whatsappSchedule: CarePlanWhatsAppSchedule;
} {
  const data = readStore();
  const elder = resolvePrimaryElder(data.elders, elderId);
  if (!elder) {
    return { elderId: null, carePlan: null, whatsappSchedule: { ...DEFAULT_WHATSAPP_SCHEDULE } };
  }
  const whatsappSchedule = elder.whatsappSchedule ?? elder.carePlan?.whatsappSchedule ?? { ...DEFAULT_WHATSAPP_SCHEDULE };
  return {
    elderId: elder.id,
    carePlan: elder.carePlan ?? null,
    whatsappSchedule,
  };
}

export function activateCarePlan(
  plan: AnalyzedCarePlan,
  opts: { elderId?: string; source?: "gemini" | "fallback"; reportFileName?: string } = {},
): CarePlanRecord {
  const now = new Date().toISOString();
  return updateStore((data) => {
    const elder = resolvePrimaryElder(data.elders, opts.elderId);
    const record: CarePlanRecord = {
      ...plan,
      id: elder?.carePlan?.id ?? `plan-${Date.now().toString(36)}`,
      source: opts.source ?? "fallback",
      reportFileName: opts.reportFileName,
      activatedAt: elder?.carePlan?.activatedAt ?? now,
      updatedAt: now,
    };

    if (elder) {
      elder.carePlan = record;
      elder.whatsappSchedule = { ...plan.whatsappSchedule };
      const firstEnabledSlot = plan.callSchedule.find((s) => s.enabled) ?? plan.callSchedule[0];
      if (firstEnabledSlot) {
        elder.callTime = firstEnabledSlot.time;
      }
      elder.doctorLimits = plan.precautions.slice(0, 2).join(" · ");
      elder.updatedAt = now;
    }

    return record;
  });
}

export function updateWhatsAppSchedule(
  schedule: CarePlanWhatsAppSchedule,
  opts: { elderId?: string } = {},
): CarePlanWhatsAppSchedule {
  const now = new Date().toISOString();
  return updateStore((data) => {
    const elder = resolvePrimaryElder(data.elders, opts.elderId);
    const next: CarePlanWhatsAppSchedule = { ...schedule };
    if (elder) {
      elder.whatsappSchedule = next;
      if (elder.carePlan) {
        elder.carePlan = {
          ...elder.carePlan,
          whatsappSchedule: next,
          updatedAt: now,
        };
      }
      elder.updatedAt = now;
    }
    return next;
  });
}
