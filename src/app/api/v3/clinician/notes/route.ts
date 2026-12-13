import { randomUUID } from "node:crypto";
import { z } from "zod";
import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { withV3Store } from "@/v3/core/repo";
import { canWritePrograms } from "@/v3/programs/clinician-auth";
import { V3_IDS } from "@/v3/core/seed-v3";

export const dynamic = "force-dynamic";

const Body = z.object({
  programId: z.string().min(1),
  text: z.string().min(1).max(2000),
});

async function handlePOST(req: Request, auth: AuthContext) {
  if (!canWritePrograms(auth.user)) {
    return Response.json({ error: "Clinician session required" }, { status: 403 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const note = {
    id: randomUUID(),
    programId: parsed.data.programId,
    clinicianId: V3_IDS.clinician,
    text: parsed.data.text,
    createdAt: new Date().toISOString(),
  };
  withV3Store((data) => {
    data.clinicianNotes = data.clinicianNotes ?? [];
    data.clinicianNotes.push(note);
  });
  return Response.json(note, { status: 201 });
}

export const POST = withAuth(handlePOST);