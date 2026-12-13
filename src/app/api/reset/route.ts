import { withAdmin } from "@/lib/server/with-auth";
import { resetStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Restores the two weeks of demo data (and the demo elder profile). Admin + demo only. */
async function handlePOST() {
  const data = resetStore();
  return Response.json({ ok: true, sessions: data.sessions.length, seededAt: data.seededAt });
}

export const POST = withAdmin(handlePOST, { liveDisabled: true });