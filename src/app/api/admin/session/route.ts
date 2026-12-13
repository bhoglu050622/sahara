import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE } from "@/v4/contracts";
import { parseAdminSession } from "@/v4/server/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const jar = await cookies();
  const token = jar.get(ADMIN_SESSION_COOKIE)?.value;
  const session = parseAdminSession(token);
  if (!session) {
    return Response.json(
      { authenticated: false, role: null, expiresAt: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  return Response.json(
    { authenticated: true, role: "admin" as const, expiresAt: new Date(session.absoluteExp).toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}