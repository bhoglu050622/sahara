import { createHmac, timingSafeEqual } from "node:crypto";

export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function GET(req: Request) {
  const verify = process.env.WHATSAPP_VERIFY_TOKEN;
  if (!verify) {
    return Response.json({ error: "WhatsApp verify token is not configured. Set WHATSAPP_VERIFY_TOKEN." }, { status: 503 });
  }
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token === verify && challenge) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return Response.json({ error: "Verification failed" }, { status: 403 });
}

export async function POST(req: Request) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) {
    return Response.json({ error: "WhatsApp app secret is not configured. Set WHATSAPP_APP_SECRET." }, { status: 503 });
  }
  const raw = await req.text();
  const signature = req.headers.get("x-hub-signature-256") ?? "";
  const expected = `sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`;
  if (!safeEqual(signature, expected)) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }
  return Response.json({ ok: true });
}
