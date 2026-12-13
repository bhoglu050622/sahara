import { withAuth } from "@/lib/server/with-auth";
import { dictateFromAudio } from "@/v3/insights/dictate";

export const dynamic = "force-dynamic";

async function handlePOST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const audio = String(body.audio ?? "");
  const lang = body.lang === "hi" ? "hi" : "en";
  const purpose = body.purpose === "physio_note" ? "physio_note" : "ask";
  const started = Date.now();
  const result = await dictateFromAudio(audio, lang, purpose);
  const { withAiTiming } = await import("@/v3/insights/ai-meta");
  return Response.json(
    withAiTiming(started, result, {
      mode: result.mode === "wispr" ? "wispr" : "stub",
      refused: result.mode === "stub",
    }),
  );
}

export const POST = withAuth(handlePOST, { role: ["family", "elder"] });