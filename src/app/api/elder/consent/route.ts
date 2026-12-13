import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { activeConsent } from "@/lib/server/consent";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Active consent-ledger row for the scoped elder (family or elder view). */
async function handleGET(_request: Request, auth: AuthContext) {
  const elder = auth.elder;
  if (!elder) return Response.json({ error: "No elder profile" }, { status: 404 });
  const data = readStore();
  const consent = activeConsent(elder.id, data.consents ?? []);
  return Response.json({ consent });
}

export const GET = withAuth(handleGET, { elderScope: true });