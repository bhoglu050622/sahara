import type { AuthContext } from "@/lib/server/with-auth";
import { recent, subscribe } from "@/v3/core/events";
import { mapCallEventToP3, SSE_REPLAY_CAP } from "@/v3/core/p3-sse";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function createLiveSseStream(request: Request, auth: AuthContext): Response {
  const url = new URL(request.url);
  const elderId = url.searchParams.get("elderId") ?? auth.elderIds[0];
  if (!elderId || !auth.elderIds.includes(elderId)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const lastHeader = request.headers.get("Last-Event-ID") ?? request.headers.get("last-event-id");
  const lastId = lastHeader ? Number.parseInt(lastHeader, 10) : 0;

  const encoder = new TextEncoder();
  let closed = false;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let unsubscribe: (() => void) | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const sendRaw = (event: string, id: number | string, data: unknown) => {
        if (closed) return;
        controller.enqueue(
          encoder.encode(`id: ${id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      };

      for (const e of recent(elderId, SSE_REPLAY_CAP)) {
        const mapped = mapCallEventToP3(e);
        if (!mapped) continue;
        if (mapped.id > 0 && mapped.id <= lastId) continue;
        sendRaw(mapped.name, mapped.id || "legacy", mapped.data);
      }

      unsubscribe = subscribe((e) => {
        if (e.elderId !== elderId) return;
        const mapped = mapCallEventToP3(e);
        if (mapped) sendRaw(mapped.name, mapped.id, mapped.data);
      });

      heartbeat = setInterval(
        () => sendRaw("heartbeat", "hb", { at: new Date().toISOString() }),
        15_000,
      );
    },
    cancel() {
      closed = true;
      if (heartbeat) clearInterval(heartbeat);
      unsubscribe?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
