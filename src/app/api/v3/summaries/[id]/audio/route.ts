import fs from "node:fs";
import { withAuth } from "@/lib/server/with-auth";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handleGET(_request: Request, _auth: unknown, ...rest: unknown[]) {
  const ctx = rest[0] as { params: Promise<{ id: string }> };
  const { id } = await ctx.params;
  const summary = readStore().weeklySummaries?.find((s) => s.id === id);
  if (!summary?.audioPath || !fs.existsSync(summary.audioPath)) {
    return new Response(null, { status: 404 });
  }
  const data = fs.readFileSync(summary.audioPath);
  return new Response(data, {
    headers: { "Content-Type": "audio/mpeg", "Content-Length": String(data.length) },
  });
}

export const GET = withAuth(handleGET, { role: ["family", "elder"] });