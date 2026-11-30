import { withStore } from "@/lib/server/store";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handleGET() {
  const messages = [...readStore().messages].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Response.json({ messages });
}

export const GET = withStore(handleGET);
