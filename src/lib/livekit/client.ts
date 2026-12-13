export type LiveKitToken = {
  token: string;
  url: string;
  room?: string;
  identity?: string;
};

/** Ask the app server for a short-lived LiveKit room token. */
export async function fetchLiveKitToken(input: { room?: string; identity?: string; name?: string } = {}): Promise<LiveKitToken> {
  const res = await fetch("/api/v4/livekit/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<LiveKitToken> & { error?: string };
  if (!res.ok || !data.token || !data.url) {
    throw new Error(data.error || "Could not fetch a LiveKit token");
  }
  return { token: data.token, url: data.url, room: data.room, identity: data.identity };
}
