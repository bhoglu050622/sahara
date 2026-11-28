import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const messages = [...readStore().messages].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Response.json({ messages });
}
