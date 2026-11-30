import { withStore } from "@/lib/server/store";
import { cookies } from "next/headers";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

async function handlePOST() {
  const jar = await cookies();
  jar.set({ ...sessionCookieOptions(0), name: SESSION_COOKIE, value: "" });
  return Response.json({ ok: true });
}

export const POST = withStore(handlePOST);
