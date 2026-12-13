import { createHmac, timingSafeEqual } from "node:crypto";
import type { WhatsAppDeliveryStage, WhatsAppMessage } from "@/lib/types";
import { getSaharaEnv } from "@/lib/env";
import { toE164 } from "@/lib/phone";
import { isAllowedPhone } from "@/lib/server/allowed-phones";
import {
  buildFreeformText,
  buildHelloWorldTemplate,
  metaPayloadForMessage,
  type MetaSendBody,
} from "./templates";
import { PROVIDER_TIMEOUT_VOICE_MS } from "@/v4/server/fetch-with-timeout";

const TIMEOUT_MS = PROVIDER_TIMEOUT_VOICE_MS;

const env = (name: string) => (process.env[name] ?? "").trim();

export function metaWhatsAppConfigured(): boolean {
  return env("META_WHATSAPP_TOKEN").length > 0 && env("META_WHATSAPP_PHONE_NUMBER_ID").length > 0;
}

export function metaGraphVersion(): string {
  return env("META_GRAPH_VERSION") || "v21.0";
}

export function metaMessagesUrl(): string {
  const id = env("META_WHATSAPP_PHONE_NUMBER_ID");
  return `https://graph.facebook.com/${metaGraphVersion()}/${id}/messages`;
}

/** Verify Meta `X-Hub-Signature-256: sha256=<hex>` over the raw POST body. */
export function verifyMetaWebhookSignature(rawBody: string, signatureHeader: string | null, appSecret: string): boolean {
  if (!appSecret || !signatureHeader) return false;
  const expected = signatureHeader.startsWith("sha256=") ? signatureHeader.slice(7) : signatureHeader;
  const digest = createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
  try {
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(digest, "hex");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function shouldSendRealWhatsApp(to: string): boolean {
  if (getSaharaEnv().mode !== "live") return false;
  if (!metaWhatsAppConfigured()) return false;
  return isAllowedPhone(to);
}

export type MetaSendResult = {
  ok: boolean;
  providerMessageId?: string;
  error?: string;
  payloads: MetaSendBody[];
};

export async function sendMetaWhatsApp(
  to: string,
  body: string,
  meta: { kind?: WhatsAppMessage["kind"]; locale?: string; salutation?: string; quote?: string },
  fetchImpl: typeof fetch = fetch,
): Promise<MetaSendResult> {
  const token = env("META_WHATSAPP_TOKEN");
  const recipient = toE164(to);
  const templatesApproved = env("META_WHATSAPP_TEMPLATES_APPROVED") === "1";
  const payloads = metaPayloadForMessage(recipient, meta.kind ?? "summary", body, {
    templatesApproved,
    locale: meta.locale,
    salutation: meta.salutation,
    quote: meta.quote,
  });

  let lastId: string | undefined;
  try {
    for (const payload of payloads) {
      const res = await fetchImpl(metaMessagesUrl(), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const text = await res.text();
      if (!res.ok) {
        return { ok: false, error: `${res.status} ${text.slice(0, 200)}`, payloads };
      }
      const json = JSON.parse(text || "{}") as { messages?: { id: string }[] };
      lastId = json.messages?.[0]?.id ?? lastId;
    }
    return { ok: true, providerMessageId: lastId, payloads };
  } catch {
    return { ok: false, error: "WhatsApp send timed out or failed", payloads };
  }
}

export function mapMetaStatusToStage(status: string): WhatsAppDeliveryStage | "failed" {
  const s = status.toLowerCase();
  if (s === "sent") return "sent";
  if (s === "delivered") return "delivered";
  if (s === "read") return "read";
  if (s === "failed") return "failed";
  return "sent";
}

/** Demo-only fake sender when keys are absent — never calls Graph. */
export async function sendFakeMetaWhatsApp(to: string, body: string): Promise<MetaSendResult> {
  const recipient = toE164(to);
  const payloads = [buildHelloWorldTemplate(recipient), buildFreeformText(recipient, body)];
  return {
    ok: true,
    providerMessageId: `wamid.fake.${Date.now().toString(36)}`,
    payloads,
  };
}