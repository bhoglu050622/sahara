import type { WaKind, UiLang } from "@/v3/contracts";
import type { WhatsAppDeliveryStage, WhatsAppMessage } from "@/lib/types";

export type V3WhatsAppMessage = WhatsAppMessage & {
  waKind?: WaKind;
  needsWaLink?: boolean;
  messageLang?: UiLang;
  waMeUrl?: string;
};

export function isV3Message(m: WhatsAppMessage): m is V3WhatsAppMessage {
  return Boolean((m as V3WhatsAppMessage).waKind);
}

export function toApiMessage(m: V3WhatsAppMessage): {
  id: string;
  elderId: string;
  kind: WaKind | "summary" | "alert";
  body: string;
  stage: string;
  at: string;
  needsWaLink?: boolean;
  waMeUrl?: string;
  to: string;
} {
  const kind = m.waKind ?? m.kind;
  return {
    id: m.id,
    elderId: m.elderId,
    kind,
    body: m.body,
    stage: m.deliveryStage ?? (m.status === "simulated" ? "sending" : m.status === "failed" ? "failed" : "sent"),
    at: m.createdAt,
    needsWaLink: m.needsWaLink,
    waMeUrl: m.waMeUrl,
    to: m.to,
  };
}

export const SIM_STAGE_MS = 750;

export function nextSimulatedStage(stage: WhatsAppDeliveryStage | undefined): WhatsAppDeliveryStage | null {
  if (!stage || stage === "sending") return "sent";
  if (stage === "sent") return "delivered";
  if (stage === "delivered") return "read";
  return null;
}