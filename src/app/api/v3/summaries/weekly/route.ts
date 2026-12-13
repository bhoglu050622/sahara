import fs from "node:fs";
import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import type { WeeklySummary } from "@/v3/contracts";
import { buildElderFacts } from "@/v3/insights/facts";
import { getLatestWeeklySummary } from "@/v3/insights/weekly";

export const dynamic = "force-dynamic";

function publicSummary(summary: WeeklySummary) {
  const { audioPath, ...rest } = summary;
  void audioPath;
  return rest;
}

function audioAvailable(summary: WeeklySummary | null): boolean {
  if (!summary?.audioPath) return false;
  try {
    return fs.existsSync(summary.audioPath);
  } catch {
    return false;
  }
}

async function handleGET(request: Request, auth: AuthContext) {
  const url = new URL(request.url);
  const elderId = url.searchParams.get("elderId") ?? auth.elderIds[0];
  if (!elderId) return Response.json({ error: "elderId required" }, { status: 400 });
  if (auth.user.role === "family" && !auth.elderIds.includes(elderId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const raw = getLatestWeeklySummary(elderId);
  const facts = buildElderFacts(elderId, 7);
  return Response.json({
    summary: raw ? publicSummary(raw) : null,
    audioAvailable: audioAvailable(raw),
    stats: {
      sessionsDone: facts.sessionsDone,
      sessionDays: facts.sessionDays,
      minutesTotal: facts.minutesTotal,
    },
  });
}

export const GET = withAuth(handleGET, { role: ["family", "elder"] });