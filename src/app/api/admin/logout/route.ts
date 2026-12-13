import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, CSRF_COOKIE } from "@/v4/contracts";
import { requireAdminMutation } from "@/v4/server/rbac";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const gate = await requireAdminMutation(request);
  if (!gate.ok) return gate.response;
  const jar = await cookies();
  jar.delete(ADMIN_SESSION_COOKIE);
  jar.delete(CSRF_COOKIE);
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}