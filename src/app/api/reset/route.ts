import { resetStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Restores the two weeks of demo data (and the demo elder profile). */
export async function POST() {
  const data = resetStore();
  return Response.json({ ok: true, sessions: data.sessions.length, seededAt: data.seededAt });
}
