import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { maybeTickEscalationOnRequest } from "@/lib/server/escalation";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handleGET(_request: Request, auth: AuthContext) {
  await maybeTickEscalationOnRequest();
  const alerts = [...readStore().alerts]
    .filter((a) => auth.elderIds.includes(a.elderId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Response.json({ alerts });
}

export const GET = withAuth(handleGET, { elderScope: true });