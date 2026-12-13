import { withAuth } from "@/lib/server/with-auth";
import { waLinkForMessage } from "@/v3/messaging/delivery";

export const dynamic = "force-dynamic";

async function handlePOST(_request: Request, _auth: unknown, ...rest: unknown[]) {
  const ctx = rest[0] as { params: Promise<{ id: string }> };
  const { id } = await ctx.params;
  const link = waLinkForMessage(id);
  if (!link) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(link);
}

export const POST = withAuth(handlePOST, { role: ["family", "elder"] });