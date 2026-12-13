import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { randomUUID } from "node:crypto";
import { updateStore } from "@/lib/server/store";
import type { WhatsAppMessage } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Simulates a family quick-reply on WhatsApp and acknowledges the linked alert. */
async function handlePOST(request: Request, auth: AuthContext) {
  let body: { body?: string; alertId?: string; sessionId?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const text = (body.body ?? "Main abhi call kar raha hoon").trim().slice(0, 500);
  if (!text) return Response.json({ error: "Empty message" }, { status: 422 });

  const elder = auth.elder;
  if (!elder) return Response.json({ error: "No linked elder" }, { status: 404 });
  const message: WhatsAppMessage = {
    id: randomUUID(),
    elderId: elder.id,
    sessionId: body.sessionId ?? null,
    to: elder.familyWhatsapp,
    toName: elder.familyName,
    body: text,
    kind: "summary",
    provider: "mock",
    status: "simulated",
    direction: "inbound",
    deliveryStage: "read",
    createdAt: new Date().toISOString(),
  };

  const alert = updateStore((data) => {
    data.messages.push(message);
    if (body.alertId) {
      const found = data.alerts.find((a) => a.id === body.alertId && auth.elderIds.includes(a.elderId));
      if (found) found.acknowledged = true;
      return found ?? null;
    }
    const open = data.alerts.find((a) => !a.acknowledged && a.severity === "urgent" && auth.elderIds.includes(a.elderId));
    if (open) open.acknowledged = true;
    return open ?? null;
  });

  return Response.json({ message, alert }, { status: 201 });
}

export const POST = withAuth(handlePOST, { role: "family", elderScope: true });