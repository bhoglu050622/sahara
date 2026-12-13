import { randomUUID } from "node:crypto";
import { z } from "zod";
import { persistRow } from "@/lib/hydrogen/persist";

export const dynamic = "force-dynamic";

const Body = z.object({
  sessionId: z.string().min(1).max(80),
  exerciseId: z.string().min(1).max(80).optional(),
  repIndex: z.number().int().min(1).max(500),
  peakAngle: z.number().min(0).max(180).optional(),
  durationMs: z.number().int().min(0).max(600_000).optional(),
  source: z.enum(["mediapipe", "voice_confirm", "manual_tap"]).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Invalid rep event" }, { status: 400 });

  const event = {
    id: randomUUID(),
    session_id: parsed.data.sessionId,
    exercise_id: parsed.data.exerciseId ?? "arm_raises",
    rep_index: parsed.data.repIndex,
    peak_angle: parsed.data.peakAngle ?? null,
    duration_ms: parsed.data.durationMs ?? null,
    source: parsed.data.source ?? "mediapipe",
    recorded_at: new Date().toISOString(),
  };
  persistRow("rep_events", event);
  return Response.json({ ok: true, id: event.id, recordedAt: event.recorded_at });
}
