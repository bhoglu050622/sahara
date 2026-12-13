import { withAdmin } from "@/lib/server/with-auth";
import { generateWeeklySummary } from "@/v3/insights/weekly";

export const dynamic = "force-dynamic";

async function handlePOST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const elderId = String(body.elderId ?? "");
  if (!elderId) return Response.json({ error: "elderId required" }, { status: 400 });
  const started = Date.now();
  const summary = await generateWeeklySummary(elderId);
  const { emit } = await import("@/v3/core/events");
  emit(`weekly-${summary.id}`, "fake", {
    kind: "summary.ready",
    data: { elderId, summaryId: summary.id },
  });
  const { geminiModelName, withAiTiming } = await import("@/v3/insights/ai-meta");
  return Response.json(
    withAiTiming(started, { summary }, {
      mode: summary.mode === "gemini" ? "gemini" : "rules",
      model: summary.mode === "gemini" ? geminiModelName() : undefined,
    }),
  );
}

export const POST = withAdmin(handlePOST);