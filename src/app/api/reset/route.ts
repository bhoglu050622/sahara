import { withStore } from "@/lib/server/store";
import { resetStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Restores the two weeks of demo data (and the demo elder profile). */
async function handlePOST() {
  const data = resetStore();
  return Response.json({ ok: true, sessions: data.sessions.length, seededAt: data.seededAt });
}

export const POST = withStore(handlePOST);
