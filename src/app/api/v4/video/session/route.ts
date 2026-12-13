import { z } from "zod";
import type { VideoSessionRequest } from "@/v4/contracts";
import { rateLimitRequest, requestIp } from "@/lib/server/ratelimit";
import { createVideoSession } from "@/v4/video/broker";
import { isSameOriginRequest, jsonError } from "@/v4/video/http";

export const dynamic = "force-dynamic";

const VideoSessionRequestSchema = z.object({
  lang: z.enum(["hi", "pa", "en"]),
  elderId: z.string().min(1).max(64).optional(),
});

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return jsonError("forbidden", "Origin not allowed", 403);
  }

  const limited = await rateLimitRequest(req, "default-ip-min", requestIp(req));
  if (limited) return limited;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("bad_request", "Invalid JSON body");
  }

  const parsed = VideoSessionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("validation_error", "Invalid video session request");
  }

  const session = await createVideoSession(parsed.data as VideoSessionRequest);
  return Response.json(session, { headers: { "Cache-Control": "no-store" } });
}