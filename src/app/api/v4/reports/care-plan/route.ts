import { z } from "zod";
import { withStore } from "@/lib/server/store";
import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { AnalyzedCarePlanSchema } from "@/v4/reports/types";
import { activateCarePlan, getActiveCarePlan } from "@/v4/reports/store";

export const dynamic = "force-dynamic";

const ActivateBodySchema = z.object({
  plan: AnalyzedCarePlanSchema,
  source: z.enum(["gemini", "fallback"]).optional(),
  reportFileName: z.string().max(200).optional(),
});

export const GET = withStore(async () => {
  const active = getActiveCarePlan();
  return Response.json(active, { headers: { "Cache-Control": "no-store" } });
});

export const POST = withStore(async (req: Request) => {
  if (!sameOriginOk(req)) return apiError("origin", "Same-origin required", 403);
  const parsed = ActivateBodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return apiError("invalid", "Invalid care plan payload", 400);

  const carePlan = activateCarePlan(parsed.data.plan, {
    source: parsed.data.source,
    reportFileName: parsed.data.reportFileName,
  });

  return Response.json(
    { ok: true, carePlan, whatsappSchedule: carePlan.whatsappSchedule },
    { headers: { "Cache-Control": "no-store" } },
  );
});
