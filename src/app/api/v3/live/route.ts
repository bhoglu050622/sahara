import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { createLiveSseStream } from "@/v3/core/live-sse";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function handleGET(request: Request, auth: AuthContext) {
  return createLiveSseStream(request, auth);
}

export const GET = withAuth(handleGET, { role: ["family", "elder"] });