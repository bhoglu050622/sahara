import { withAuth } from "@/lib/server/with-auth";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handleGET() {
  const data = readStore();
  const jobs = [...(data.jobs ?? [])].slice(-50).reverse();
  return Response.json({ jobs });
}

export const GET = withAuth(handleGET, { role: "family" });