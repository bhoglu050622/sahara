import { withStore } from "@/lib/server/store";
import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { CarePlanWhatsAppScheduleSchema } from "@/v4/reports/types";
import { getActiveCarePlan, updateWhatsAppSchedule } from "@/v4/reports/store";

export const dynamic = "force-dynamic";

export const GET = withStore(async () => {
  const active = getActiveCarePlan();
  return Response.json(
    {
      whatsappSchedule: active.whatsappSchedule,
      carePlan: active.carePlan,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
});

export const POST = withStore(async (req: Request) => {
  if (!sameOriginOk(req)) return apiError("origin", "Same-origin required", 403);
  const parsed = CarePlanWhatsAppScheduleSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return apiError("invalid", "Invalid WhatsApp schedule settings", 400);

  const whatsappSchedule = updateWhatsAppSchedule(parsed.data);
  return Response.json({ ok: true, whatsappSchedule }, { headers: { "Cache-Control": "no-store" } });
});
