import { z } from "zod";
import { withAdmin } from "@/lib/server/with-auth";
import type { CallEventKind, Carrier } from "@/v3/contracts";
import { emit } from "@/v3/core/events";

export const dynamic = "force-dynamic";

const BodySchema = z.object({
  callId: z.string(),
  carrier: z.enum(["exotel_ivr", "vobiz_stream", "exotel_stream", "browser", "fake"]),
  kind: z.string(),
  data: z.record(z.string(), z.unknown()).optional(),
});

async function handlePOST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const { callId, carrier, kind, data } = parsed.data;
  const event = emit(callId, carrier as Carrier, { kind: kind as CallEventKind, data });
  return Response.json({ event });
}

export const POST = withAdmin(handlePOST);