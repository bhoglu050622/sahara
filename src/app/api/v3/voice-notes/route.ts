import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { listVoiceNotes, saveVoiceNote } from "@/v3/messaging/voice-notes";

export const dynamic = "force-dynamic";

async function handleGET(request: Request, auth: AuthContext) {
  const url = new URL(request.url);
  const elderId = url.searchParams.get("elderId") ?? auth.elderIds[0];
  if (!elderId) return Response.json({ error: "elderId required" }, { status: 400 });
  if (auth.user.role === "family" && !auth.elderIds.includes(elderId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const notes = listVoiceNotes(elderId).map((n) => ({
    id: n.id,
    elderId: n.elderId,
    from: n.from,
    durationSec: n.durationSec,
    playable: n.playable,
    playedAt: n.playedAt,
    createdAt: n.createdAt,
  }));
  return Response.json({ notes });
}

async function handlePOST(request: Request, auth: AuthContext) {
  const form = await request.formData();
  const elderId = String(form.get("elderId") ?? auth.elderIds[0] ?? "");
  if (!elderId) return Response.json({ error: "elderId required" }, { status: 400 });
  if (auth.user.role === "family" && !auth.elderIds.includes(elderId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const file = form.get("audio");
  if (!(file instanceof Blob)) return Response.json({ error: "audio required" }, { status: 400 });
  const mime = file.type || "audio/webm";
  const durationSec = Number(form.get("durationSec") ?? 0) || 1;
  const buffer = Buffer.from(await file.arrayBuffer());
  try {
    const note = await saveVoiceNote({
      elderId,
      from: auth.user.name,
      buffer,
      mime,
      durationSec,
    });
    return Response.json({ id: note.id, playable: note.playable });
  } catch (err) {
    const message = (err as Error).message;
    return Response.json({ error: message }, { status: 400 });
  }
}

export const GET = withAuth(handleGET, { role: ["family", "elder"] });
export const POST = withAuth(handlePOST, { role: ["family", "elder"] });