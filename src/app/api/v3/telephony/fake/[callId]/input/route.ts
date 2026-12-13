import { z } from "zod";
import type { FlowInput } from "@/v3/contracts";
import { deliverInput } from "@/v3/telephony/deliver";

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

export async function POST(req: Request, ctx: { params: Promise<{ callId: string }> }) {
  const { callId } = await ctx.params;
  const parsed = FlowInputSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const output = await deliverInput(callId, parsed.data as FlowInput, "fake");
  return Response.json(output);
}