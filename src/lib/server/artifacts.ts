import { randomUUID } from "node:crypto";
import { dateKey } from "@/lib/dates";
import {
  alertMessageCode,
  buildSummaryMessage,
  buildUrgentAlertMessage,
  renderAlertMessage,
} from "@/lib/summary";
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
    const category = session.redFlag.category;
    const coded = alertMessageCode(session)!;
    alerts.push({
      ...base,
      id: randomUUID(),
      severity: "urgent",
      reason: renderAlertMessage(coded, "hi-Latn"),
      code: coded.code,
      params: coded.params,
      quote: session.redFlag.quote,
      acknowledged: false,
      escalationState: "open",
      dedupeKey: `${elder.id}:${category}:${dateKey(new Date(now))}`,
      ladder: [],
    });
  } else if (session.status === "stopped") {
    const coded = alertMessageCode(session)!;
    alerts.push({
      ...base,
      id: randomUUID(),
      severity: "info",
      reason: renderAlertMessage(coded, "hi-Latn"),
      code: coded.code,
      params: coded.params,
      quote: session.concerns.at(-1) ?? "",
      acknowledged: false,
    });
  } else if (session.painAfter === "high") {
    const coded = alertMessageCode(session)!;
    alerts.push({
      ...base,
      id: randomUUID(),
      severity: "info",
      reason: renderAlertMessage(coded, "hi-Latn"),
      code: coded.code,
      params: coded.params,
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
