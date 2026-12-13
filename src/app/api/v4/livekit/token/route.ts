import { createHmac } from "node:crypto";
import { z } from "zod";

export const dynamic = "force-dynamic";

const Body = z.object({
  room: z.string().min(1).max(80).optional(),
  identity: z.string().min(1).max(80).optional(),
  name: z.string().min(1).max(80).optional(),
});

function b64url(value: string) {
  return Buffer.from(value).toString("base64url");
}

function signLiveKitToken(apiKey: string, apiSecret: string, claims: Record<string, unknown>) {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify(claims));
  const data = `${header}.${payload}`;
  const signature = createHmac("sha256", apiSecret).update(data).digest("base64url");
  return `${data}.${signature}`;
}

export async function POST(req: Request) {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const url = process.env.LIVEKIT_URL;
  if (!apiKey || !apiSecret || !url) {
    return Response.json(
      {
        available: false,
        reason: "on_device_companion",
        message: "Companion runs on this device; room token not required.",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Invalid token request" }, { status: 400 });

  const now = Math.floor(Date.now() / 1000);
  const room = parsed.data.room ?? "papa-ji-morning";
  const identity = parsed.data.identity ?? "papa-ji";
  const token = signLiveKitToken(apiKey, apiSecret, {
    iss: apiKey,
    sub: identity,
    name: parsed.data.name ?? "Papa ji",
    nbf: now,
    exp: now + 60 * 60,
    video: {
      roomJoin: true,
      room,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    },
  });

  return Response.json({ token, url, room, identity }, { headers: { "Cache-Control": "no-store" } });
}
