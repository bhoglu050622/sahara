import { buildVoiceFallbackStatus } from "@/v4/server/voice-fallback-status";
import { requireAdminSession } from "@/v4/server/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const gate = await requireAdminSession(request);
  if (!gate.ok) return gate.response;
  const status = await buildVoiceFallbackStatus();
  return Response.json(status, { headers: { "Cache-Control": "no-store" } });
}