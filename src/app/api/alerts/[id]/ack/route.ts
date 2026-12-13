import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { acknowledgeEscalation } from "@/lib/server/escalation";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Family acknowledges a safety alert — stops the escalation ladder. */
async function handlePOST(_request: Request, auth: AuthContext, ...rest: unknown[]) {
  const { id } = await (rest[0] as { params: Promise<{ id: string }> }).params;
  const existing = readStore().alerts.find((a) => a.id === id && auth.elderIds.includes(a.elderId));
  if (!existing) return Response.json({ error: "Alert not found" }, { status: 404 });

  const alert = await acknowledgeEscalation(id);
  if (!alert) return Response.json({ error: "Alert not found" }, { status: 404 });
  return Response.json({ alert });
}

export const POST = withAuth(handlePOST, { role: "family", elderScope: true });