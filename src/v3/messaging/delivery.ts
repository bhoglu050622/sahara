import { randomUUID } from "node:crypto";
import type { WaKind, UiLang } from "@/v3/contracts";
import { getSaharaEnv } from "@/lib/env";
import { toE164 } from "@/lib/phone";
import { readStore, updateStore } from "@/lib/server/store";
import {
  buildFreeformText,
  buildHelloWorldTemplate,
} from "@/lib/server/whatsapp/templates";
import {
  metaMessagesUrl,
  metaWhatsAppConfigured,
  sendMetaWhatsApp,
  shouldSendRealWhatsApp,
} from "@/lib/server/whatsapp/client";
import { sendTwilioWhatsApp, shouldSendTwilioWhatsApp, twilioWhatsAppConfigured } from "@/lib/server/whatsapp/twilio";
import { emit } from "@/v3/core/events";
import { renderWaBody, type WaFill } from "@/v3/messaging/wa-templates";
import { SIM_STAGE_MS, type V3WhatsAppMessage, toApiMessage } from "@/v3/messaging/message-record";

export type WhatsAppDeliveryMode = "twilio" | "meta" | "wa_me" | "simulated";

export function resolveWhatsAppMode(): WhatsAppDeliveryMode {
  if (getSaharaEnv().mode === "demo") return "simulated";
  if (twilioWhatsAppConfigured()) return "twilio";
  if (metaWhatsAppConfigured()) return "meta";
  return "wa_me";
}

export function buildWaMeUrl(to: string, body: string): string {
  const digits = toE164(to).replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(body)}`;
}

export type QueueMessageInput = {
  elderId: string;
  callId: string;
  sessionId?: string | null;
  to: string;
  toName: string;
  waKind: WaKind;
  lang: UiLang;
  fill?: WaFill;
  urgent?: boolean;
  /** Caller awaits deliverMessage itself (serverless-safe: no setImmediate after the response). */
  inlineDelivery?: boolean;
};

function emitWaEvent(callId: string, elderId: string, kind: "whatsapp.queued" | "whatsapp.sent" | "whatsapp.failed", data: Record<string, unknown>) {
  try {
    emit(callId, "fake", { kind, data: { elderId, ...data } });
  } catch {
    // never throw on call path
  }
}

export function queueFamilyMessage(input: QueueMessageInput): string {
  const id = randomUUID();
  const body = renderWaBody(input.waKind, input.lang, input.fill);
  const mode = resolveWhatsAppMode();
  const waMeUrl = buildWaMeUrl(input.to, body);
  const msg: V3WhatsAppMessage = {
    id,
    elderId: input.elderId,
    sessionId: input.sessionId ?? null,
    to: input.to,
    toName: input.toName,
    body,
    kind: input.urgent ? "alert" : "summary",
    provider: mode === "simulated" ? "simulated" : mode === "meta" || mode === "twilio" ? mode : "wa_me",
    status: mode === "simulated" ? "simulated" : "sent",
    deliveryStage: mode === "simulated" ? "sending" : "sent",
    createdAt: new Date().toISOString(),
    direction: "outbound",
    waKind: input.waKind,
    messageLang: input.lang,
    waMeUrl,
    needsWaLink: mode === "wa_me",
  };

  updateStore((data) => {
    data.messages.push(msg);
  });

  emitWaEvent(input.callId, input.elderId, "whatsapp.queued", { messageId: id, waKind: input.waKind });

  if (input.inlineDelivery) return id;
  setImmediate(() => {
    void deliverMessage(id, input.callId).catch(() => {
      emitWaEvent(input.callId, input.elderId, "whatsapp.failed", { messageId: id });
    });
  });

  return id;
}

export async function deliverMessage(messageId: string, callId: string): Promise<void> {
  const snap = readStore().messages.find((m) => m.id === messageId) as V3WhatsAppMessage | undefined;
  if (!snap) return;
  const mode = resolveWhatsAppMode();

  if (mode === "simulated") {
    scheduleSimulatedStages(messageId, callId);
    emitWaEvent(callId, snap.elderId, "whatsapp.sent", { messageId });
    return;
  }

  if (mode === "wa_me") {
    updateStore((data) => {
      const m = data.messages.find((x) => x.id === messageId) as V3WhatsAppMessage | undefined;
      if (!m) return;
      m.needsWaLink = true;
      m.deliveryStage = "sent";
      m.status = "simulated";
    });
    emitWaEvent(callId, snap.elderId, "whatsapp.sent", { messageId, needsWaLink: true });
    return;
  }

  if (mode === "twilio") {
    if (!shouldSendTwilioWhatsApp(snap.to)) {
      console.warn("[sahara] twilio WhatsApp skipped (not allowlisted):", snap.to);
      updateStore((data) => {
        const m = data.messages.find((x) => x.id === messageId) as V3WhatsAppMessage | undefined;
        if (!m) return;
        m.status = "failed";
        m.error = "Recipient not on SAHARA_ALLOWED_PHONES";
      });
      emitWaEvent(callId, snap.elderId, "whatsapp.failed", { messageId, error: "not_allowlisted" });
      return;
    }
    const sent = await sendTwilioWhatsApp(snap.to, snap.body);
    console.log("[sahara] twilio WhatsApp result:", JSON.stringify({ to: snap.to, ok: sent.ok, sid: sent.providerMessageId, error: sent.error }));
    updateStore((data) => {
      const m = data.messages.find((x) => x.id === messageId) as V3WhatsAppMessage | undefined;
      if (!m) return;
      if (sent.ok) {
        m.status = "sent";
        m.providerMessageId = sent.providerMessageId;
        m.deliveryStage = "sent";
        m.needsWaLink = false;
      } else {
        // Graceful fallback: keep the on-screen preview + wa.me link; never leave the family card empty.
        m.status = "simulated";
        m.deliveryStage = "sent";
        m.needsWaLink = true;
        m.error = sent.error;
      }
    });
    emitWaEvent(callId, snap.elderId, "whatsapp.sent", { messageId, needsWaLink: !sent.ok });
    return;
  }

  if (!shouldSendRealWhatsApp(snap.to)) {
    updateStore((data) => {
      const m = data.messages.find((x) => x.id === messageId) as V3WhatsAppMessage | undefined;
      if (!m) return;
      m.status = "failed";
      m.error = "Recipient not on SAHARA_ALLOWED_PHONES";
    });
    emitWaEvent(callId, snap.elderId, "whatsapp.failed", { messageId, error: "not_allowlisted" });
    return;
  }

  const metaResult = await sendMetaFreeformOrTemplate(snap);
  updateStore((data) => {
    const m = data.messages.find((x) => x.id === messageId) as V3WhatsAppMessage | undefined;
    if (!m) return;
    if (metaResult.ok) {
      m.status = "sent";
      m.providerMessageId = metaResult.providerMessageId;
      m.deliveryStage = "sent";
      m.needsWaLink = metaResult.needsWaLink;
    } else {
      m.status = "failed";
      m.error = metaResult.error;
    }
  });
  emitWaEvent(
    callId,
    snap.elderId,
    metaResult.ok ? "whatsapp.sent" : "whatsapp.failed",
    { messageId, needsWaLink: metaResult.needsWaLink },
  );
}

async function sendMetaFreeformOrTemplate(
  msg: V3WhatsAppMessage,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; providerMessageId?: string; error?: string; needsWaLink?: boolean }> {
  const token = (process.env.META_WHATSAPP_TOKEN ?? "").trim();
  const recipient = toE164(msg.to);
  const freeform = buildFreeformText(recipient, msg.body);
  try {
    const res = await fetchImpl(metaMessagesUrl(), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(freeform),
      signal: AbortSignal.timeout(10_000),
    });
    const text = await res.text();
    if (res.ok) {
      const json = JSON.parse(text || "{}") as { messages?: { id: string }[] };
      return { ok: true, providerMessageId: json.messages?.[0]?.id };
    }
    if (text.includes("131047")) {
      const tpl = buildHelloWorldTemplate(recipient);
      const tplRes = await fetchImpl(metaMessagesUrl(), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(tpl),
        signal: AbortSignal.timeout(10_000),
      });
      const tplText = await tplRes.text();
      if (!tplRes.ok) return { ok: false, error: tplText.slice(0, 200) };
      const json = JSON.parse(tplText || "{}") as { messages?: { id: string }[] };
      return { ok: true, providerMessageId: json.messages?.[0]?.id, needsWaLink: true };
    }
    return { ok: false, error: `${res.status} ${text.slice(0, 200)}` };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

const simTimers = new Map<string, ReturnType<typeof setTimeout>[]>();

export function clearSimulatedDeliveryTimers() {
  for (const list of simTimers.values()) {
    for (const t of list) clearTimeout(t);
  }
  simTimers.clear();
}

function scheduleSimulatedStages(messageId: string, callId: string) {
  clearSimulatedDeliveryTimersFor(messageId);
  const list: ReturnType<typeof setTimeout>[] = [];
  let stage: "sending" | "sent" | "delivered" | "read" | undefined = "sending";
  const steps = ["sent", "delivered", "read"] as const;
  steps.forEach((next, idx) => {
    const t = setTimeout(() => {
      updateStore((data) => {
        const m = data.messages.find((x) => x.id === messageId);
        if (!m) return;
        m.deliveryStage = next;
        if (next === "read") m.status = "simulated";
      });
      stage = next;
      if (next === "read") {
        const elderId = readStore().messages.find((m) => m.id === messageId)?.elderId;
        if (elderId) emitWaEvent(callId, elderId, "whatsapp.sent", { messageId, deliveryStage: next });
      }
    }, SIM_STAGE_MS * (idx + 1));
    list.push(t);
  });
  simTimers.set(messageId, list);
  void stage;
}

function clearSimulatedDeliveryTimersFor(messageId: string) {
  const old = simTimers.get(messageId);
  if (old) for (const t of old) clearTimeout(t);
  simTimers.delete(messageId);
}

export function listMessagesForElder(elderId: string) {
  return readStore()
    .messages.filter((m) => m.elderId === elderId && m.direction !== "inbound")
    .slice(-50)
    .map((m) => toApiMessage(m as V3WhatsAppMessage));
}

export function waLinkForMessage(messageId: string): { url: string } | null {
  const m = readStore().messages.find((x) => x.id === messageId) as V3WhatsAppMessage | undefined;
  if (!m) return null;
  const url = m.waMeUrl ?? buildWaMeUrl(m.to, m.body);
  return { url };
}

export async function sendMetaWhatsAppLive(
  to: string,
  body: string,
  meta: Parameters<typeof sendMetaWhatsApp>[2],
  fetchImpl?: typeof fetch,
) {
  return sendMetaWhatsApp(to, body, meta, fetchImpl);
}

export { sendMetaFreeformOrTemplate };