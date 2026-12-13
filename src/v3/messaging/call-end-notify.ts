import type { Carrier } from "@/v3/contracts";
import { readStore, updateStore } from "@/lib/server/store";
import { deliverMessage, queueFamilyMessage } from "@/v3/messaging/delivery";
import { elderById } from "@/v3/messaging/alerts";
import { isAllowedPhone } from "@/lib/server/allowed-phones";

const notified = new Set<string>();

/** Facts about the last call end, for WhatsApp follow-up Q&A. */
export type CallEndFacts = {
  callId: string;
  elderId: string;
  status: "completed" | "disconnected_early" | "stopped";
  durationSec: number;
  reason: string;
  endedAt: string;
};

/**
 * Family WhatsApp on EVERY call end (completed, early disconnect, hangup). Idempotent per callId:
 * WS close + Vobiz hangup webhook both landing here still send exactly one message.
 * Awaited by the caller so Vercel does not drop the send after the response returns.
 */
export async function notifyFamilyOnCallEnd(input: {
  callId: string;
  elderId: string;
  carrier: Carrier;
  phase: string;
  stopReason?: string;
  startedAt?: string;
  transcriptSnippet?: string;
}): Promise<CallEndFacts | null> {
  const { callId } = input;
  if (notified.has(callId)) return null;
  // red flag / pain / no-answer / tired rest already have their own family messages.
  if (input.stopReason && ["red_flag", "no_answer", "tired_rest"].includes(input.stopReason)) return null;
  if (input.phase === "red_flag" || input.phase === "no_answer") return null;
  const existing = readStore().calls?.find((c) => c.id === callId);
  if (existing?.familyNotifiedAt) return null;
  notified.add(callId);

  const elder = elderById(input.elderId);
  if (!elder) return null;
  const startedAt = existing?.startedAt ?? input.startedAt ?? new Date().toISOString();
  const endedAt = new Date().toISOString();
  const durationSec = Math.max(0, Math.round((Date.parse(endedAt) - Date.parse(startedAt)) / 1000));
  const completed = input.phase === "ended" && (!input.stopReason || input.stopReason === "completed");
  const status: CallEndFacts["status"] = completed
    ? "completed"
    : input.stopReason === "hangup"
      ? "disconnected_early"
      : "stopped";
  const reason =
    status === "completed"
      ? "finished the session"
      : input.stopReason === "hangup"
        ? "the phone line hung up before the session finished (the call was cut or put down)"
        : "stopped (" + (input.stopReason ?? "unknown") + ")";

  updateStore((data) => {
    const c = data.calls?.find((x) => x.id === callId);
    if (c) {
      c.familyNotifiedAt = endedAt;
      c.endedAt = c.endedAt ?? endedAt;
      c.durationSec = durationSec;
      c.disconnectReason = reason;
      c.endStatus = status;
      if (input.transcriptSnippet) c.transcriptSnippet = input.transcriptSnippet.slice(0, 400);
    }
    if (status !== "completed") {
      if (!data.familyPending) data.familyPending = {};
      data.familyPending[input.elderId] = { offer: "recall", at: endedAt };
    }
  });

  const lang = readStore().elderExt?.[input.elderId]?.callLang === "en" ? "en" : "hi";
  const name = elder.salutation || elder.name || "Papa ji";
  const overrideTo = (process.env.SAHARA_FAMILY_WHATSAPP_TO || process.env.TWILIO_WHATSAPP_DEFAULT_TO || "").trim();
  const recipientTo =
    overrideTo && (elder.isDemo || !elder.familyWhatsapp || !isAllowedPhone(elder.familyWhatsapp))
      ? overrideTo
      : elder.familyWhatsapp;
  console.log("[sahara] call-end-notify queueing WhatsApp", JSON.stringify({ callId, elderId: input.elderId, isDemo: !!elder.isDemo, recipientTo, status }));
  const id = queueFamilyMessage({
    elderId: input.elderId,
    callId,
    sessionId: callId,
    to: recipientTo,
    toName: elder.familyName,
    waKind: status === "completed" ? "summary" : "disconnected",
    lang: status === "completed" ? lang : "en",
    fill: { minutes: Math.max(1, Math.round(durationSec / 60)), seconds: durationSec, name, done: 3, total: 3 },
    inlineDelivery: true,
  });
  try {
    await deliverMessage(id, callId);
  } catch (err) {
    console.error("[sahara] call-end WhatsApp failed:", err instanceof Error ? err.message : String(err));
  }
  return { callId, elderId: input.elderId, status, durationSec, reason, endedAt };
}

export function resetCallEndNotifyForTests(): void {
  notified.clear();
}
