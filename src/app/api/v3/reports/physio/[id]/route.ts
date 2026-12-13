import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { readStore } from "@/lib/server/store";
import { buildPhysioReport, reportToCsv, reportToHtml } from "@/v3/programs/physio-report";
import { ensureProgramsSeed } from "@/v3/programs/seed-programs";

export const dynamic = "force-dynamic";

async function handleGET(req: Request, _auth: AuthContext, ...rest: unknown[]) {
  const { id: programId } = await (rest[0] as { params: Promise<{ id: string }> }).params;
  const u = new URL(req.url);
  const week = Number(u.searchParams.get("week") ?? "3");
  const format = u.searchParams.get("format") ?? "json";
  const data = readStore();
  ensureProgramsSeed(data);
  const program = data.programs?.find((p) => p.id === programId);
  if (!program) return Response.json({ error: "Not found" }, { status: 404 });
  const report = buildPhysioReport(data, program, week);

  if (format === "csv") {
    return new Response(reportToCsv(report), {
      headers: { "Content-Type": "text/csv; charset=utf-8" },
    });
  }
  if (format === "html") {
    return new Response(reportToHtml(report, program), {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
  return Response.json({ report });
}

export const GET = withAuth(handleGET);