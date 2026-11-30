import { withStore } from "@/lib/server/store";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handleGET() {
  const alerts = [...readStore().alerts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Response.json({ alerts });
}

export const GET = withStore(handleGET);
