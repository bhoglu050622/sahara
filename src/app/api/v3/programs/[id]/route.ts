import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { canWritePrograms } from "@/v3/programs/clinician-auth";
import { getProgram, patchProgram } from "@/v3/programs/service";

export const dynamic = "force-dynamic";

async function handleGET(_req: Request, _auth: AuthContext, ...rest: unknown[]) {
  const { id } = await (rest[0] as { params: Promise<{ id: string }> }).params;
  const program = getProgram(id);
  if (!program) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(program);
}

async function handlePATCH(req: Request, auth: AuthContext, ...rest: unknown[]) {
  if (!canWritePrograms(auth.user)) {
    return Response.json({ error: "Clinician session required" }, { status: 403 });
  }
  const { id } = await (rest[0] as { params: Promise<{ id: string }> }).params;
  const body = await req.json().catch(() => ({}));
  const result = patchProgram(id, body);
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status ?? 400 });
  return Response.json(result.program);
}

export const GET = withAuth(handleGET);
export const PATCH = withAuth(handlePATCH);