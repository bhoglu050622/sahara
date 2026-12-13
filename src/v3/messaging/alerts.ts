import { randomUUID } from "node:crypto";
import { dateKey } from "@/lib/dates";
import { enqueueEscalationLadder } from "@/lib/server/escalation";
import { readStore, updateStore } from "@/lib/server/store";
import type { Alert, Elder } from "@/lib/types";

export async function raiseUrgentAlert(
  elder: Elder,
  opts: { callId: string; sessionId?: string | null; reason: string; quote?: string; category?: string },
): Promise<Alert> {
  const now = new Date().toISOString();
  const alert: Alert = {
    id: randomUUID(),
    elderId: elder.id,
    sessionId: opts.sessionId ?? null,
    severity: "urgent",
    reason: opts.reason,
    quote: opts.quote ?? "",
    acknowledged: false,
    escalationState: "open",
    dedupeKey: `${elder.id}:${opts.category ?? "urgent"}:${dateKey(new Date(now))}`,
    ladder: [],
    createdAt: now,
  };
  updateStore((data) => {
    data.alerts.push(alert);
  });
  await enqueueEscalationLadder(alert, elder, { primaryWhatsAppAlreadySent: true });
  try {
    const { emit } = await import("@/v3/core/events");
    emit(opts.callId, "fake", { kind: "alert.raised", data: { alertId: alert.id, severity: "urgent" } });
  } catch {
    // ignore
  }
  return alert;
}

export function elderById(elderId: string): Elder | undefined {
  return readStore().elders.find((e) => e.id === elderId);
}

export function clinicianWhatsappForElder(elderId: string): string | null {
  const data = readStore();
  const ext = data.elderExt?.[elderId];
  const program = data.programs?.find((p) => p.id === ext?.programId);
  const clinician = data.clinicians?.find((c) => c.id === program?.clinicianId);
  return clinician?.whatsapp ?? null;
}