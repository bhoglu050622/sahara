import { CAST } from "@/v4/contracts";
import { requireAuth } from "@/lib/server/with-auth";
import { createV4SseStream, streamDemoOnly } from "@/v4/server/sse-stream";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const demoOnly = streamDemoOnly();
  if (demoOnly) {
    return createV4SseStream({ demoOnly: true });
  }

  const auth = await requireAuth(request, { role: ["family", "clinician"] });
  if (auth instanceof Response) {
    return createV4SseStream({ demoOnly: true });
  }

  const elderId = new URL(request.url).searchParams.get("elderId") ?? auth.elderIds[0] ?? CAST.elder.id;
  if (!auth.elderIds.includes(elderId)) {
    return Response.json({ error: { code: "forbidden", message: "Forbidden" } }, { status: 403 });
  }

  return createV4SseStream({ demoOnly: false, elderId });
}