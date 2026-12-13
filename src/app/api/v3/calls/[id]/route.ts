import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { getRepo } from "@/v3/core/repo";

export const dynamic = "force-dynamic";

async function handleGET(_request: Request, auth: AuthContext, ...rest: unknown[]) {
  const { id } = await (rest[0] as { params: Promise<{ id: string }> }).params;
  const repo = getRepo();
  const call = repo.call(id);
  if (!call) return Response.json({ error: "Not found" }, { status: 404 });
  if (!auth.elderIds.includes(call.elderId)) return Response.json({ error: "Forbidden" }, { status: 403 });
  const events = repo.callEvents().filter((e) => e.callId === id);
  return Response.json({ call, events });
}

export const GET = withAuth(handleGET, { role: ["family", "elder"] });