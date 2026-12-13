import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { readStore } from "@/lib/server/store";
import { buildTraceFromEvents, getCallTrace } from "@/v3/core/call-trace";
import type { P3CallTraceResponse } from "@/v3/contracts/p3";

export const dynamic = "force-dynamic";

async function handleGET(_request: Request, auth: AuthContext, ...rest: unknown[]) {
  const { id: callId } = await (rest[0] as { params: Promise<{ id: string }> }).params;
  const data = readStore();
  const call = data.calls?.find((c) => c.id === callId);
  if (!call) return Response.json({ error: "Not found" }, { status: 404 });
  if (auth.user.role === "family" && !auth.elderIds.includes(call.elderId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const elder = data.elders.find((e) => e.id === call.elderId);
  const trace = getCallTrace(callId) ?? buildTraceFromEvents(callId);
  if (!trace) return Response.json({ error: "No trace" }, { status: 404 });

  const body: P3CallTraceResponse = {
    callId,
    elder: {
      id: call.elderId,
      callname: elder?.salutation || elder?.name || "Elder",
    },
    startedAt: trace.startedAt,
    steps: trace.steps,
    guardrail: trace.guardrail,
    stop9Ms: trace.stop9Ms,
    ai: {
      mode: process.env.GEMINI_API_KEY ? "gemini" : "rules",
      latencyMs: 0,
    },
  };
  return Response.json(body);
}

export const GET = withAuth(handleGET, { role: ["family", "elder"] });