import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { getSaharaEnv } from "@/lib/env";
import { DEMO_IDS } from "@/lib/auth/constants";
import {
  buildSignedBrowserStreamQuery,
  publicBrowserStreamWssUrl,
} from "@/lib/server/gateway/browser-stream-url";

export const dynamic = "force-dynamic";

async function handlePOST(req: Request, auth: AuthContext) {
  void auth;
  const body = (await req.json().catch(() => ({}))) as { elderId?: string; persona?: string };
  const elderId = body.elderId?.trim() || DEMO_IDS.elder;
  const persona = body.persona?.trim() || "hi";
  const env = getSaharaEnv();
  const base =
    env.GATEWAY_PUBLIC_WSS_URL ??
    (env.GATEWAY_INTERNAL_URL
      ? env.GATEWAY_INTERNAL_URL.replace(/^http/, "ws")
      : "ws://127.0.0.1:8080");
  const signed = buildSignedBrowserStreamQuery({ elderId, persona });
  const wsUrl = publicBrowserStreamWssUrl(base, signed);
  return Response.json({ wsUrl, callId: signed.callId, persona: signed.persona });
}

export const POST = withAuth(handlePOST, { elderScope: true });