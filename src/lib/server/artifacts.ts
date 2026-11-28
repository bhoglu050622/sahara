import { randomUUID } from "node:crypto";
import { buildSummaryMessage, buildUrgentAlertMessage, redFlagReason } from "@/lib/summary";
import type { Alert, Elder, SessionRecord, WhatsAppMessage } from "@/lib/types";

/** Alerts and family WhatsApp messages that a finished session should produce. */
export function buildArtifacts(elder: Elder, session: SessionRecord): { alerts: Alert[]; messages: WhatsAppMessage[] } {
  const now = new Date().toISOString();
  const alerts: Alert[] = [];
  const messages: WhatsAppMessage[] = [];
  const base = {
    elderId: elder.id,
    sessionId: session.id,
    createdAt: now,
  };

  if (session.redFlag) {
    alerts.push({
      ...base,
      id: randomUUID(),
      severity: "urgent",
      reason: redFlagReason(session.redFlag),
      quote: session.redFlag.quote,
      acknowledged: false,
    });
  } else if (session.status === "stopped") {
    alerts.push({
      ...base,
      id: randomUUID(),
      severity: "info",
      reason: "Session beech mein roka gaya (stopped early)",
      quote: session.concerns.at(-1) ?? "",
      acknowledged: false,
    });
  } else if (session.painAfter === "high") {
    alerts.push({
      ...base,
      id: randomUUID(),
      severity: "info",
      reason: "Session ke baad dard 'bahut' (high pain after session)",
      quote: "",
      acknowledged: false,
    });
  }

  const msg = (kind: WhatsAppMessage["kind"], body: string): WhatsAppMessage => ({
    ...base,
    id: randomUUID(),
    to: elder.familyWhatsapp,
    toName: elder.familyName,
    body,
    kind,
    provider: "pending",
    status: "simulated",
  });

  const urgent = buildUrgentAlertMessage(elder, session);
  if (urgent) messages.push(msg("alert", urgent));
  messages.push(msg("summary", buildSummaryMessage(elder, session)));
  return { alerts, messages };
}
