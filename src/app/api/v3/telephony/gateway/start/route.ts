import { z } from "zod";
import type { Carrier } from "@/v3/contracts";
import { withAdmin } from "@/lib/server/with-auth";
import { startGatewayCall } from "@/v3/telephony/gateway-bridge";

export const dynamic = "force-dynamic";

const Body = z.object({
  elderId: z.string().min(1),
  carrier: z.enum(["exotel_ivr", "vobiz_stream", "exotel_stream", "browser", "fake"]),
  providerCallSid: z.string().optional(),
  callId: z.string().optional(),
});

async function handlePOST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const { elderId, carrier, providerCallSid, callId } = parsed.data;
  try {
    const result = await startGatewayCall({
      elderId,
      carrier: carrier as Carrier,
      providerCallSid,
      callId,
    });
    return Response.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "start failed";
    return Response.json({ error: message }, { status: 422 });
  }
}

export const POST = withAdmin(handlePOST);