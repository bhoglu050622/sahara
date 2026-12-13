import { z } from "zod";
import { startCall } from "@/v3/telephony/start";

export const dynamic = "force-dynamic";

const Body = z.object({ elderId: z.string().min(1) });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const { callId, carrier, output } = await startCall(parsed.data.elderId, "manual", "fake");
  return Response.json({ callId, carrier, output });
}