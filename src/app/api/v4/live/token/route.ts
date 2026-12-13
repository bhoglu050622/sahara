import { z } from "zod";
import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { mintLiveToken } from "@/v4/live/server-token";

export const dynamic = "force-dynamic";

const Body = z.object({ model: z.string().max(60).optional(), lean: z.boolean().optional() });

export async function POST(req: Request) {
  if (!sameOriginOk(req)) return apiError("origin", "Same-origin required", 403);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return apiError("invalid", "Invalid token request", 400);
  const result = await mintLiveToken(parsed.data.model, fetch, { lean: parsed.data.lean });
  return Response.json(result, { status: 200, headers: { "Cache-Control": "no-store" } });
}
