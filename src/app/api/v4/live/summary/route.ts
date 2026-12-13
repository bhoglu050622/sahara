import { z } from "zod";
import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { allowDelivery, deliverFamilyUpdate } from "@/v4/live/summary";

export const dynamic = "force-dynamic";

const Body = z.object({
  sessionId: z.string().min(1).max(80),
  kind: z.enum(["summary", "alert"]),
  lang: z.string().max(20).optional(),
  languages: z.array(z.string().max(20)).max(12).optional(),
  transcript: z.array(z.object({ who: z.enum(["papa", "sahara"]), text: z.string().max(600) })).max(60).default([]),
  reps: z.number().int().min(0).max(500).default(0),
  target: z.number().int().min(1).max(500).default(8),
  pains: z.array(z.object({ level: z.enum(["kam", "thoda", "bahut"]), where: z.string().max(60).optional() })).max(20).default([]),
  stops: z.number().int().min(0).max(50).default(0),
  minutes: z.number().min(0).max(120).optional(),
  alertReason: z.enum(["stop9", "pain_bahut", "red_flag"]).optional(),
});

/** Session-end family summary + immediate Stop-9 / bahut alerts. Dry run unless SAHARA_FAMILY_WHATSAPP=live. */
export async function POST(req: Request) {
  if (!sameOriginOk(req)) return apiError("origin", "Same-origin required", 403);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return apiError("invalid", "Invalid summary request", 400);
  const report = { ...parsed.data, at: new Date().toISOString() };
  if (!allowDelivery(report)) return Response.json({ skipped: "duplicate" }, { headers: { "Cache-Control": "no-store" } });
  const result = await deliverFamilyUpdate(report);
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
