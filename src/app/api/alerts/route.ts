import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const alerts = [...readStore().alerts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Response.json({ alerts });
}
