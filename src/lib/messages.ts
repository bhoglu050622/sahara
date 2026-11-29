import type { WhatsAppMessage } from "@/lib/types";

/** Most recent outbound urgent alert, regardless of the order messages are stored in. */
export function latestAlertMessage(messages: WhatsAppMessage[]): WhatsAppMessage | undefined {
  let latest: WhatsAppMessage | undefined;
  for (const m of messages) {
    if (m.kind !== "alert" || m.direction === "inbound") continue;
    if (!latest || m.createdAt > latest.createdAt) latest = m;
  }
  return latest;
}
