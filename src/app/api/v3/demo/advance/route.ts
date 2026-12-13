import { z } from "zod";
import { getSaharaEnv } from "@/lib/env";
import { withAuth } from "@/lib/server/with-auth";
import { DEMO_IDS } from "@/lib/auth/constants";
import { advanceDemoClock } from "@/v3/core/demo-clock";
import { emitStateChanged } from "@/v3/core/events";
import { runDueJobs } from "@/v3/jobs";

export const dynamic = "force-dynamic";

const Body = z.object({ ms: z.number().int().positive().max(7 * 24 * 60 * 60 * 1000) });

async function handlePOST(req: Request) {
  if (getSaharaEnv().mode !== "demo") {
    return Response.json({ error: "Demo mode only" }, { status: 403 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const now = advanceDemoClock(parsed.data.ms);
  const jobs = await runDueJobs(now);
  emitStateChanged(DEMO_IDS.elder, "demo_advance");
  return Response.json({ clock: now.toISOString(), jobs });
}

export const POST = withAuth(handlePOST, { role: ["family", "elder"] });