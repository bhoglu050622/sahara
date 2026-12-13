import { randomUUID } from "node:crypto";
import { z } from "zod";
import { withAdmin } from "@/lib/server/with-auth";
import { dateKey } from "@/lib/dates";
import { enqueueEscalationLadder, maybeTickEscalationOnRequest, tickEscalation } from "@/lib/server/escalation";
import { readStore, updateStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const postSchema = z.object({
  elderId: z.string().min(1),
  sessionId: z.string().optional(),
  severity: z.enum(["urgent", "info"]),
  reason: z.string().min(1).max(300),
  quote: z.string().max(300).optional(),
  category: z.string().max(40).optional(),
  createdAt: z.string().datetime().optional(),
});

/** Voice gateway posts a Tier-1 alert and starts the ladder. */
async function handlePOST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = postSchema.safeParse(raw);
  if (!parsed.success) return Response.json({ error: "Invalid alert payload" }, { status: 422 });

  const data = parsed.data;
  const elder = readStore().elders.find((e) => e.id === data.elderId);
  if (!elder) return Response.json({ error: "Elder not found" }, { status: 404 });

  const createdAt = data.createdAt ?? new Date().toISOString();
  const category = data.category ?? (data.severity === "urgent" ? "tier1" : "info");
  const alert = {
    id: randomUUID(),
    elderId: elder.id,
    sessionId: data.sessionId ?? null,
    severity: data.severity,
    reason: data.reason,
    quote: data.quote ?? "",
    createdAt,
    acknowledged: false,
    escalationState: data.severity === "urgent" ? ("open" as const) : undefined,
    dedupeKey: `${elder.id}:${category}:${dateKey(new Date(createdAt))}`,
    ladder: data.severity === "urgent" ? [] : undefined,
  };

  updateStore((store) => {
    store.alerts.push(alert);
  });

  if (alert.severity === "urgent") {
    await enqueueEscalationLadder(alert, elder, { primaryWhatsAppAlreadySent: false });
  }

  return Response.json({ alert }, { status: 201 });
}

/** Worker tick: process due escalation steps (every ~15 s on the gateway). */
async function handlePATCH() {
  const ran = await tickEscalation();
  return Response.json({ ok: true, processed: ran });
}

/** Demo: also tick when the internal route is read. */
async function handleGET() {
  await maybeTickEscalationOnRequest();
  const alerts = readStore().alerts.filter((a) => a.severity === "urgent" && a.ladder && a.ladder.length > 0);
  return Response.json({ alerts });
}

export const POST = withAdmin(handlePOST);
export const PATCH = withAdmin(handlePATCH);
export const GET = withAdmin(handleGET);