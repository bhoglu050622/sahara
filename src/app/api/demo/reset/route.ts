import { isDemoUser } from "@/lib/auth/account-snapshot";
import { getSaharaEnv } from "@/lib/env";
import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { resetStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Demo-only: signed-in demo elder/family can reseed sandbox data without the admin token. */
async function handlePOST(_request: Request, auth: AuthContext) {
  if (getSaharaEnv().mode !== "demo") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  if (!isDemoUser(auth.user.id)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const data = resetStore();
  return Response.json({ ok: true, sessions: data.sessions.length, seededAt: data.seededAt });
}

export const POST = withAuth(handlePOST, { role: ["elder", "family"], rateLimit: "none" });