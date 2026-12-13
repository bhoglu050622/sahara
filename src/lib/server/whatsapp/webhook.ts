import { randomUUID } from "node:crypto";
import { waIdToE164 } from "@/lib/server/allowed-phones";
import { updateStore, readStore } from "@/lib/server/store";
import type { WhatsAppDeliveryStage, WhatsAppMessage } from "@/lib/types";
import { acknowledgeEscalation } from "@/lib/server/escalation";
import { isAlertAckQuickReply } from "./templates";
import { mapMetaStatusToStage } from "./client";
import { ingestWhatsAppAudioMessage } from "./audio-inbound";

const MAX_SEEN = 400;

type MetaMessage = {
  from?: string;
  id?: string;
  type?: string;
  text?: { body?: string };
  audio?: { id?: string };
  button?: { text?: string; payload?: string };
  interactive?: { type?: string; button_reply?: { title?: string; id?: string } };
  context?: { id?: string };
};

type MetaStatus = {
  id?: string;
  status?: string;
  recipient_id?: string;
  errors?: { title?: string; message?: string }[];
};

type MetaChangeValue = {
  messages?: MetaMessage[];
  statuses?: MetaStatus[];
};

export type MetaWebhookPayload = {
  object?: string;
  entry?: { id?: string; changes?: { field?: string; value?: MetaChangeValue }[] }[];
};

function trimSeen(ids: string[]): string[] {
  if (ids.length <= MAX_SEEN) return ids;
  return ids.slice(ids.length - MAX_SEEN);
}

/** Returns false when this webhook id was already processed (idempotent ack). */
export function claimWebhookEvent(eventId: string): boolean {
  let claimed = false;
  updateStore((data) => {
    const seen = data.whatsappWebhookSeen ?? [];
    if (seen.includes(eventId)) {
      claimed = false;
      return;
    }
    data.whatsappWebhookSeen = trimSeen([...seen, eventId]);
    claimed = true;
  });
  return claimed;
}

function findElderByFamilyWa(waFrom: string) {
  const e164 = waIdToE164(waFrom);
  return readStore().elders.find((e) => waIdToE164(e.familyWhatsapp) === e164);
}

function inboundText(msg: MetaMessage): string {
  if (msg.type === "button" && msg.button?.text) return msg.button.text;
  if (msg.type === "interactive" && msg.interactive?.button_reply?.title) return msg.interactive.button_reply.title;
  if (msg.text?.body) return msg.text.body;
  if (msg.button?.payload) return msg.button.payload;
  return "";
}

export function acknowledgeAlertForElder(elderId: string, replyBody: string, contextMessageId?: string) {
  return updateStore((data) => {
    const elder = data.elders.find((e) => e.id === elderId);
    if (!elder) return null;

    const inbound: WhatsAppMessage = {
      id: randomUUID(),
      elderId,
      sessionId: null,
      to: elder.familyWhatsapp,
      toName: elder.familyName,
      body: replyBody,
      kind: "summary",
      provider: "meta",
      status: "sent",
      direction: "inbound",
      deliveryStage: "read",
      createdAt: new Date().toISOString(),
    };

    let linkedAlert = null;
    if (contextMessageId) {
      const outbound = data.messages.find((m) => m.providerMessageId === contextMessageId && m.elderId === elderId);
      if (outbound?.sessionId) {
        inbound.sessionId = outbound.sessionId;
        linkedAlert =
          data.alerts.find((a) => a.sessionId === outbound.sessionId && a.severity === "urgent" && !a.acknowledged) ??
          null;
      }
    }
    if (!linkedAlert) {
      linkedAlert =
        data.alerts.find((a) => a.elderId === elderId && a.severity === "urgent" && !a.acknowledged) ?? null;
    }
    if (linkedAlert) linkedAlert.acknowledged = true;
    data.messages.push(inbound);
    return linkedAlert;
  });
}

function applyStatusUpdate(status: MetaStatus) {
  const wamid = status.id;
  if (!wamid || !status.status) return;
  const mapped = mapMetaStatusToStage(status.status);
  updateStore((data) => {
    const msg = data.messages.find((m) => m.providerMessageId === wamid);
    if (!msg) return;
    if (mapped === "failed") {
      msg.status = "failed";
      const err = status.errors?.[0];
      msg.error = err?.message ?? err?.title ?? "WhatsApp delivery failed";
      return;
    }
    msg.deliveryStage = mapped as WhatsAppDeliveryStage;
    if (msg.status !== "failed") msg.status = "sent";
  });
}

export type WebhookProcessResult = {
  processed: number;
  duplicates: number;
  ackedAlertId?: string;
};

export async function processMetaWebhookPayload(payload: MetaWebhookPayload): Promise<WebhookProcessResult> {
  let processed = 0;
  let duplicates = 0;
  let ackedAlertId: string | undefined;

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      if (!value) continue;

      for (const st of value.statuses ?? []) {
        const eventId = st.id ? `status:${st.id}:${st.status}` : "";
        if (!eventId) continue;
        if (!claimWebhookEvent(eventId)) {
          duplicates += 1;
          continue;
        }
        applyStatusUpdate(st);
        processed += 1;
      }

      for (const msg of value.messages ?? []) {
        const eventId = msg.id ? `msg:${msg.id}` : "";
        if (!eventId || !msg.from) continue;
        if (!claimWebhookEvent(eventId)) {
          duplicates += 1;
          continue;
        }

        const elder = findElderByFamilyWa(msg.from);
        if (elder && msg.type === "audio" && msg.audio?.id) {
          await ingestWhatsAppAudioMessage({
            elderId: elder.id,
            fromName: elder.familyName,
            mediaId: msg.audio.id,
          });
          processed += 1;
          continue;
        }

        const text = inboundText(msg);
        if (elder && isAlertAckQuickReply(text)) {
          const alert = acknowledgeAlertForElder(elder.id, text.trim(), msg.context?.id);
          if (alert) {
            ackedAlertId = alert.id;
            await acknowledgeEscalation(alert.id);
          }
        } else if (elder && text.trim()) {
          acknowledgeAlertForElder(elder.id, text.trim(), msg.context?.id);
        }
        processed += 1;
      }
    }
  }

  return { processed, duplicates, ackedAlertId };
}