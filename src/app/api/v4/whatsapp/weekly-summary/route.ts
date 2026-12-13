import { z } from "zod";
import { withStore } from "@/lib/server/store";
import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { generateWeeklySummary } from "@/v4/whatsapp/weekly-summary";

export const dynamic = "force-dynamic";

const WeeklySummaryRequestSchema = z.object({
  language: z.string().min(2).max(24).optional(),
  action: z.enum(["generate", "queue"]).default("generate"),
  includePhysio: z.boolean().default(true),
});

/**
 * POST /api/v4/whatsapp/weekly-summary
 * Generates an AI Weekly Care Digest via Gemini (with deterministic fallback)
 * and optionally queues/sends it while strictly respecting SAHARA_FAMILY_WHATSAPP=dry_run.
 */
export const POST = withStore(async (req: Request) => {
  if (!sameOriginOk(req)) return apiError("origin", "Same-origin required", 403);
  const parsed = WeeklySummaryRequestSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return apiError("invalid", "Invalid weekly summary request", 400);

  const result = await generateWeeklySummary({
    language: parsed.data.language,
    action: parsed.data.action,
    includePhysio: parsed.data.includePhysio,
  });

  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
});
