import { API, CAST, type V4EventInput } from "@/v4/contracts";

export type ClientV4EventInput = Omit<V4EventInput, "elderId" | "source"> &
  Partial<Pick<V4EventInput, "elderId" | "source">>;

/** Client-originated v4 events (server republishes on /api/v4/events). Fails open for demo UX. */
export async function emitV4Event(input: ClientV4EventInput): Promise<void> {
  try {
    await fetch(API.events, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...input,
        elderId: input.elderId ?? CAST.elder.id,
        source: input.source ?? "video_call",
      }),
      cache: "no-store",
      credentials: "same-origin",
    });
  } catch {
    /* demo page must not break */
  }
}