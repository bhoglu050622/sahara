import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { canWritePrograms } from "@/v3/programs/clinician-auth";
import { createProgram, listPrograms } from "@/v3/programs/service";

export const dynamic = "force-dynamic";

async function handleGET(req: Request) {
  const u = new URL(req.url);
  const elderId = u.searchParams.get("elderId") ?? undefined;
  return Response.json({ programs: listPrograms(elderId) });
}

async function handlePOST(req: Request, auth: AuthContext) {
  if (!canWritePrograms(auth.user)) {
    return Response.json({ error: "Clinician session required" }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const result = createProgram(body);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json(result.program, { status: 201 });
}

export const GET = withAuth(handleGET);
export const POST = withAuth(handlePOST);