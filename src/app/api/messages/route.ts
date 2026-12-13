import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handleGET(_request: Request, auth: AuthContext) {
  const messages = [...readStore().messages]
    .filter((m) => auth.elderIds.includes(m.elderId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Response.json({ messages });
}

export const GET = withAuth(handleGET, { elderScope: true });