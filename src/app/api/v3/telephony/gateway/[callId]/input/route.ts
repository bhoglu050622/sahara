import { z } from "zod";
import type { Carrier, FlowInput } from "@/v3/contracts";
import { withAdmin } from "@/lib/server/with-auth";
import { inputGatewayCall } from "@/v3/telephony/gateway-bridge";

export const dynamic = "force-dynamic";

const FlowInputSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("answered") }),
  z.object({ type: z.literal("dtmf"), digit: z.string() }),
  z.object({
    type: z.literal("speech"),
    text: z.string(),
    final: z.boolean(),
    confidence: z.number().optional(),
  }),
  z.object({ type: z.literal("timeout") }),
  z.object({ type: z.literal("timer"), name: z.literal("calm_check") }),
  z.object({ type: z.literal("hangup") }),
]);

const Body = z.object({
  carrier: z.enum(["exotel_ivr", "vobiz_stream", "exotel_stream", "browser", "fake"]).optional(),
  input: FlowInputSchema,
  elderId: z.string().min(1).optional(),
});

async function handlePOST(req: Request, ...rest: unknown[]) {
  const { callId } = await (rest[0] as { params: Promise<{ callId: string }> }).params;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const carrier = (parsed.data.carrier ?? "vobiz_stream") as Carrier;
  try {
    const output = await inputGatewayCall(callId, parsed.data.input as FlowInput, carrier, parsed.data.elderId);
    return Response.json(output);
  } catch (err) {
    const message = err instanceof Error ? err.message : "input failed";
    return Response.json({ error: message }, { status: 422 });
  }
}

export const POST = withAdmin(handlePOST);