import { verifyMetaWebhookSignature } from "@/lib/server/whatsapp/client";
import { processMetaWebhookPayload } from "@/lib/server/whatsapp/webhook";

export const dynamic = "force-dynamic";

const env = (name: string) => (process.env[name] ?? "").trim();

/** Meta webhook verification (hub.challenge). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const verifyToken = env("META_VERIFY_TOKEN");

  if (mode === "subscribe" && token && verifyToken && token === verifyToken && challenge) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return Response.json({ error: "Forbidden" }, { status: 403 });
}

/** Signed WhatsApp Cloud API events — delivery ticks, inbound quick replies. */
export async function POST(request: Request) {
  const appSecret = env("META_APP_SECRET");
  if (!appSecret) {
    return Response.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");
  if (!verifyMetaWebhookSignature(rawBody, signature, appSecret)) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const result = await processMetaWebhookPayload(payload as import("@/lib/server/whatsapp/webhook").MetaWebhookPayload);
  return Response.json({ ok: true, ...result });
}