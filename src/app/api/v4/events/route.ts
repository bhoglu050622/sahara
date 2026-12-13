import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { v4EventInputBody } from "@/v4/server/schemas";
import { handleClientV4Event } from "@/v4/server/v4-events-handler";
import { enforceRateLimit, rateLimitResponse, requestIp } from "@/lib/server/ratelimit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOriginOk(request)) return apiError("origin", "Same-origin required", 403);

  const rl = await enforceRateLimit("default-ip-min", `${requestIp(request)}:v4-events`);
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("bad_body", "Invalid JSON", 400);
  }
  const parsed = v4EventInputBody.safeParse(body);
  if (!parsed.success) return apiError("validation", "Invalid event", 400);

  const event = handleClientV4Event(parsed.data);
  return Response.json(
    { id: event.id, ts: event.ts, type: event.type },
    { headers: { "Cache-Control": "no-store" } },
  );
}