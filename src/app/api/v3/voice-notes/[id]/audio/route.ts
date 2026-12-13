import fs from "node:fs";
import { withAuth } from "@/lib/server/with-auth";
import { audioFileForNote, getVoiceNote } from "@/v3/messaging/voice-notes";

export const dynamic = "force-dynamic";

async function handleGET(request: Request, _auth: unknown, ...rest: unknown[]) {
  const ctx = rest[0] as { params: Promise<{ id: string }> };
  const { id } = await ctx.params;
  const note = getVoiceNote(id);
  if (!note) return new Response(null, { status: 404 });
  const file = audioFileForNote(note);
  if (!fs.existsSync(file)) return new Response(null, { status: 404 });
  const stat = fs.statSync(file);
  const range = request.headers.get("range");
  const contentType = note.mime || "audio/mpeg";

  if (range) {
    const m = /bytes=(\d+)-(\d*)/.exec(range);
    if (m) {
      const start = Number(m[1]);
      const end = m[2] ? Number(m[2]) : stat.size - 1;
      const chunk = fs.createReadStream(file, { start, end });
      return new Response(chunk as unknown as BodyInit, {
        status: 206,
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(end - start + 1),
          "Content-Range": `bytes ${start}-${end}/${stat.size}`,
          "Accept-Ranges": "bytes",
        },
      });
    }
  }

  const data = fs.readFileSync(file);
  return new Response(data, {
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(stat.size),
      "Accept-Ranges": "bytes",
    },
  });
}

export const GET = withAuth(handleGET, { role: ["family", "elder"] });