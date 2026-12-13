import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { readStore } from "@/lib/server/store";
import { emit } from "@/v3/core/events";
import { buildPhysioReport } from "@/v3/programs/physio-report";
import { ensureProgramsSeed } from "@/v3/programs/seed-programs";

export const dynamic = "force-dynamic";

async function handlePOST(_req: Request, _auth: AuthContext, ...rest: unknown[]) {
  const { id: programId } = await (rest[0] as { params: Promise<{ id: string }> }).params;
  const data = readStore();
  ensureProgramsSeed(data);
  const program = data.programs?.find((p) => p.id === programId);
  if (!program) return Response.json({ error: "Not found" }, { status: 404 });
  const report = buildPhysioReport(data, program, program.week);
  const event = emit("system", "fake", {
    kind: "alert.raised",
    data: {
      level: "info",
      kind: "physio_report",
      programId,
      reportId: report.id,
    },
  });
  return Response.json({ sent: true, event, report });
}

export const POST = withAuth(handlePOST);