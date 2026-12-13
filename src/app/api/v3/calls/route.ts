import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { getRepo } from "@/v3/core/repo";
import { recent } from "@/v3/core/events";

export const dynamic = "force-dynamic";

async function handleGET(request: Request, auth: AuthContext) {
  const url = new URL(request.url);
  const elderId = url.searchParams.get("elderId") ?? auth.elderIds[0];
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 20), 100);
  if (!elderId || !auth.elderIds.includes(elderId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const repo = getRepo();
  const calls = repo.calls().filter((c) => c.elderId === elderId).slice(0, limit);
  return Response.json({ calls, events: recent(elderId, 20) });
}

export const GET = withAuth(handleGET, { role: ["family", "elder"] });