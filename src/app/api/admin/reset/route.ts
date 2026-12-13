import { resetDemoState } from "@/v4/server/seed";
import { requireAdminMutation } from "@/v4/server/rbac";
import { publishEvent } from "@/v4/runtime/bus";
import { CAST } from "@/v4/contracts";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const gate = await requireAdminMutation(request);
  if (!gate.ok) return gate.response;
  await resetDemoState();
  publishEvent({
    type: "demo.reset",
    source: "admin",
    elderId: CAST.elder.id,
    payload: {},
  });
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}