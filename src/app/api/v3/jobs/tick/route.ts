// STUB route — owner E replaces body; admin gate required.
import { withAdmin } from "@/lib/server/with-auth";
import { runDueJobs } from "@/v3/jobs";
import { now } from "@/v3/context/now";

export const dynamic = "force-dynamic";

async function handlePOST() {
  return Response.json({ jobs: await runDueJobs(now()) });
}

export const POST = withAdmin(handlePOST);