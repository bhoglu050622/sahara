import { recentEvents, subscribe } from "@/v4/runtime/bus";
import type { V4Event } from "@/v4/contracts";
import { getModeSync } from "@/v4/runtime/mode";
import { recent as recentV3, subscribe as subscribeV3 } from "@/v3/core/events";
import { mapCallEventToP3 } from "@/v3/core/p3-sse";

export function createV4SseStream(opts: { demoOnly: boolean; elderId?: string | null }): Response {
  const encoder = new TextEncoder();
  let closed = false;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let unsubV4: (() => void) | undefined;
  let unsubV3: (() => void) | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const sendV4 = (event: V4Event) => {
        if (closed) return;
        if (opts.demoOnly && !event.demo) return;
        if (opts.elderId && event.elderId !== opts.elderId) return;
        controller.enqueue(
          encoder.encode(`event: v4\ndata: ${JSON.stringify(event)}\n\n`),
        );
      };

      controller.enqueue(encoder.encode("retry: 3000\n\n"));

      for (const e of recentEvents(20)) sendV4(e);

      unsubV4 = subscribe(sendV4);

      const elderId = opts.elderId;
      if (elderId) {
        for (const e of recentV3(elderId, 20)) {
          const mapped = mapCallEventToP3(e);
          if (mapped && !closed) {
            controller.enqueue(
              encoder.encode(`event: ${mapped.name}\ndata: ${JSON.stringify(mapped.data)}\n\n`),
            );
          }
        }
        unsubV3 = subscribeV3((e) => {
          if (e.elderId !== elderId) return;
          const mapped = mapCallEventToP3(e);
          if (mapped && !closed) {
            controller.enqueue(
              encoder.encode(`event: ${mapped.name}\ndata: ${JSON.stringify(mapped.data)}\n\n`),
            );
          }
        });
      }

      heartbeat = setInterval(() => {
        if (!closed) controller.enqueue(encoder.encode(`: ping\n\n`));
      }, 15_000);
    },
    cancel() {
      closed = true;
      if (heartbeat) clearInterval(heartbeat);
      unsubV4?.();
      unsubV3?.();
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

export function streamDemoOnly(): boolean {
  return getModeSync() === "demo";
}