import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { handleSandboxInterrupt } from "@/v4/sandbox/handle-interrupt";
import { sandboxInterruptBody } from "@/v4/sandbox/interrupt-schema";
import { enforceRateLimit, rateLimitResponse, requestIp } from "@/lib/server/ratelimit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOriginOk(request)) return apiError("origin", "Same-origin required", 403);

  const rl = await enforceRateLimit("default-ip-min", `${requestIp(request)}:v4-sandbox-interrupt`);
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("bad_body", "Invalid JSON", 400);
  }

  const parsed = sandboxInterruptBody.safeParse(body);
  if (!parsed.success) return apiError("validation", "Invalid body", 400);

  const result = await handleSandboxInterrupt(parsed.data);
  const raw = JSON.stringify(result);
  if (/apiKey|Bearer|sk-|x-goog-api-key/i.test(raw)) {
    return apiError("internal", "Unexpected response shape", 500);
  }

  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}