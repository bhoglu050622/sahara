import "server-only";
import { CAST, PAIN_HALT_THRESHOLD } from "@/v4/contracts";
import type { V4EventInput } from "@/v4/contracts";
import { publishEvent } from "@/v4/runtime/bus";
import { getModeSync } from "@/v4/runtime/mode";

export function handleClientV4Event(input: V4EventInput): ReturnType<typeof publishEvent> {
  const event = publishEvent(input);
  if (input.type === "pain.reported") {
    const score = Number((input.payload as { score?: number }).score ?? 0);
    if (score >= PAIN_HALT_THRESHOLD) {
      publishEvent({
        type: "alert.raised",
        source: input.source,
        elderId: input.elderId || CAST.elder.id,
        payload: { score, halted: true, sessionId: (input.payload as { sessionId?: string }).sessionId ?? "unknown" },
      });
      publishEvent({
        type: "whatsapp.queued",
        source: "system",
        elderId: input.elderId || CAST.elder.id,
        payload: {
          to: "rohit",
          text: `Papa ji reported pain ${score}/5. Session halted.`,
        },
      });
      publishEvent({
        type: "whatsapp.queued",
        source: "system",
        elderId: input.elderId || CAST.elder.id,
        payload: {
          to: "dr-neha-mehta",
          text: `Papa ji reported pain ${score}/5 during a session.`,
        },
      });
    }
  }
  if (getModeSync() === "demo" && !event.demo) {
    /* demo mode forces demo flag at publish */
  }
  return event;
}