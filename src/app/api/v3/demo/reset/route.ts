import { withAuth } from "@/lib/server/with-auth";
import { DEMO_IDS } from "@/lib/auth/constants";
import { emitStateChanged } from "@/v3/core/events";
import { reseedV3Canonical } from "@/v3/core/seed-v3";

export const dynamic = "force-dynamic";

async function handlePOST() {
  const started = Date.now();
  reseedV3Canonical();
  emitStateChanged(DEMO_IDS.elder, "demo_reset");
  return Response.json({ ok: true, ms: Date.now() - started });
}

export const POST = withAuth(handlePOST, { role: ["family", "elder"] });