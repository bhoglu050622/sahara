import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { buildDashboardState } from "@/v3/core/dashboard-state";

export const dynamic = "force-dynamic";

async function handleGET(request: Request, auth: AuthContext) {
  const url = new URL(request.url);
  const elderId = url.searchParams.get("elderId") ?? auth.elderIds[0];
  if (!elderId) return Response.json({ error: "elderId required" }, { status: 400 });
  if (auth.user.role === "family" && !auth.elderIds.includes(elderId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const state = buildDashboardState(elderId);
  if (!state) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(state);
}

export const GET = withAuth(handleGET, { role: ["family", "elder"] });