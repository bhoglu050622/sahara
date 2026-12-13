import { randomUUID } from "node:crypto";
import { z } from "zod";
import { persistRow } from "@/lib/hydrogen/persist";

export const dynamic = "force-dynamic";

const Body = z.object({
  sessionId: z.string().min(1).max(80).optional(),
  trigger: z.enum(["dtmf_9", "keyword_ruko", "ui_stop_9", "pain_bahut", "red_flag_phrase"]),
  latencyMs: z.number().int().min(0).max(60_000).optional(),
  transcript: z.string().max(280).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Invalid safety stop" }, { status: 400 });

  const event = {
    id: randomUUID(),
    session_id: parsed.data.sessionId ?? null,
    trigger_type: parsed.data.trigger,
    interrupt_latency_ms: parsed.data.latencyMs ?? null,
    transcript_snippet: parsed.data.transcript ?? null,
    created_at: new Date().toISOString(),
  };
  persistRow("safety_events", event);
  return Response.json({ ok: true, id: event.id, recordedAt: event.created_at });
}
