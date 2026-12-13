import { buildGatherResponse } from "@/v3/telephony/exotel-handlers";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const step = url.searchParams.get("step") ?? "consent";
  const callSid = url.searchParams.get("CallSid") ?? url.searchParams.get("callSid") ?? "";
  if (!callSid) {
    return Response.json({ error: "CallSid required" }, { status: 400 });
  }
  const body = buildGatherResponse(step, callSid);
  if (body instanceof Response) return body;
  return Response.json(body, {
    headers: { "content-type": "application/json" },
  });
}