import { ask } from "@/v3/insights/ask";
import { geminiModelName, withAiTiming } from "@/v3/insights/ai-meta";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const started = Date.now();
  const body = await req.json().catch(() => ({}));
  const answer = await ask(String(body.elderId ?? ""), String(body.question ?? ""), body.lang === "hi" ? "hi" : "en");
  return Response.json(
    withAiTiming(started, answer, {
      mode: answer.mode === "gemini" ? "gemini" : "rules",
      model: answer.mode === "gemini" ? geminiModelName() : undefined,
      refused: Boolean(answer.refused),
    }),
  );
}
