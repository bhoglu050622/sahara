import { withStore } from "@/lib/server/store";
import { updateStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Family marks an alert as seen ("Maine baat kar li"). */
async function handlePATCH(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const alert = updateStore((data) => {
    const found = data.alerts.find((a) => a.id === id);
    if (found) found.acknowledged = true;
    return found ?? null;
  });
  if (!alert) return Response.json({ error: "Alert not found" }, { status: 404 });
  return Response.json({ alert });
}

export const PATCH = withStore(handlePATCH);
