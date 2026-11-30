import { withStore } from "@/lib/server/store";
import { randomUUID } from "node:crypto";
import { currentUser } from "@/lib/auth/server-user";
import { elderForUser } from "@/lib/server/elders";
import { readStore, updateStore } from "@/lib/server/store";
import type { WhatsAppMessage } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Simulates a family quick-reply on WhatsApp and acknowledges the linked alert. */
async function handlePOST(request: Request) {
  let body: { body?: string; alertId?: string; sessionId?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const text = (body.body ?? "Main abhi call kar raha hoon").trim().slice(0, 500);
  if (!text) return Response.json({ error: "Empty message" }, { status: 422 });

  const user = await currentUser();
  if (!user || user.role !== "family") return Response.json({ error: "Forbidden" }, { status: 403 });
  const elder = elderForUser(readStore(), user);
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
      const found = data.alerts.find((a) => a.id === body.alertId);
      if (found) found.acknowledged = true;
      return found ?? null;
    }
    const open = data.alerts.find((a) => !a.acknowledged && a.severity === "urgent");
    if (open) open.acknowledged = true;
    return open ?? null;
  });

  return Response.json({ message, alert }, { status: 201 });
}

export const POST = withStore(handlePOST);
