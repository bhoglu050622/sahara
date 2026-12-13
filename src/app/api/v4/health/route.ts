import { buildHealthReport } from "@/v4/health/report";

export const dynamic = "force-dynamic";

export async function GET() {
  const report = buildHealthReport();
  return Response.json(report, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}