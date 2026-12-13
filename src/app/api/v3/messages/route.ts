import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { listMessagesForElder } from "@/v3/messaging/delivery";

export const dynamic = "force-dynamic";

async function handleGET(request: Request, auth: AuthContext) {
  const url = new URL(request.url);
  const elderId = url.searchParams.get("elderId") ?? auth.elderIds[0];
  if (!elderId) return Response.json({ error: "elderId required" }, { status: 400 });
  if (auth.user.role === "family" && !auth.elderIds.includes(elderId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  return Response.json({ messages: listMessagesForElder(elderId) });
}

export const GET = withAuth(handleGET, { role: ["family", "elder"] });