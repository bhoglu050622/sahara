import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { acknowledgeEscalation } from "@/lib/server/escalation";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Family marks an alert as seen ("Maine baat kar li"). */
async function handlePATCH(_request: Request, auth: AuthContext, ...rest: unknown[]) {
  const { id } = await (rest[0] as { params: Promise<{ id: string }> }).params;
  const exists = readStore().alerts.some((a) => a.id === id && auth.elderIds.includes(a.elderId));
  if (!exists) return Response.json({ error: "Alert not found" }, { status: 404 });
  const alert = await acknowledgeEscalation(id);
  if (!alert) return Response.json({ error: "Alert not found" }, { status: 404 });
  return Response.json({ alert });
}

export const PATCH = withAuth(handlePATCH, { role: "family", elderScope: true });