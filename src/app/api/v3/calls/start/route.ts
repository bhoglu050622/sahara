import { z } from "zod";
import type { Carrier } from "@/v3/contracts";
import { startCall } from "@/v3/telephony/start";
import { carrierNeedsAdminSession } from "@/v3/telephony/admin-gate";
import { requireAdminSession } from "@/v4/server/rbac";

export const dynamic = "force-dynamic";

const Body = z.object({
  elderId: z.string().min(1),
  carrier: z
    .enum(["auto", "exotel_ivr", "vobiz_stream", "exotel_stream", "browser", "fake"])
    .optional(),
  reason: z.enum(["scheduled", "retry", "callback", "manual"]).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });

  if (carrierNeedsAdminSession(parsed.data.carrier)) {
    const gate = await requireAdminSession(req);
    if (!gate.ok) return gate.response;
  }

  try {
    const result = await startCall(
      parsed.data.elderId,
      parsed.data.reason ?? "manual",
      parsed.data.carrier === "auto" ? undefined : (parsed.data.carrier as Carrier | undefined),
    );
    return Response.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const status = msg.includes("ALLOWED_PHONES") ? 403 : 404;
    return Response.json({ error: msg }, { status });
  }
}
