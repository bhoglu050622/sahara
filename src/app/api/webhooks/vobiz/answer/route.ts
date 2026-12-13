import { buildVobizStreamAnswerXml } from "@/lib/server/vobiz/answer-xml";
import { buildAnswerStreamWssUrl, vobizStatusCallbackUrl } from "@/lib/server/vobiz/client";
import { verifyVobizRequestV3 } from "@/lib/server/vobiz/signature";
import { resolveVobizCreds } from "@/lib/server/vobiz/client";
import { updateCallAttemptState } from "@/lib/server/call-attempts";

export const dynamic = "force-dynamic";

const env = (name: string) => (process.env[name] ?? "").trim();

async function readForm(request: Request): Promise<Record<string, string>> {
  const ctype = request.headers.get("content-type") ?? "";
  if (ctype.includes("application/json")) {
    const json = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(json).map(([k, v]) => [k, String(v ?? "")]));
  }
  const form = await request.formData().catch(() => null);
  if (!form) return {};
  const out: Record<string, string> = {};
  form.forEach((v, k) => {
    out[k] = String(v);
  });
  return out;
}

function verifyRequest(request: Request): boolean {
  const token = env("VOBIZ_AUTH_TOKEN") || resolveVobizCreds()?.token || "";
  if (!token) return process.env.SAHARA_MODE !== "live";
  return verifyVobizRequestV3(request, token);
}

/** Vobiz answer_url — returns Stream XML pointing at the signed gateway WSS leg. */
export async function POST(request: Request) {
  if (!verifyRequest(request)) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }

  const url = new URL(request.url);
  const callId = url.searchParams.get("callId") ?? "";
  const elderId = url.searchParams.get("elderId") ?? "";
  const attemptRaw = url.searchParams.get("attempt") ?? "1";
  const attempt = Number.parseInt(attemptRaw, 10);
  if (!callId || !elderId) {
    return Response.json({ error: "callId and elderId required" }, { status: 400 });
  }

  const form = await readForm(request);
  const callUuid = form.CallUUID ?? form.RequestUUID ?? "";
  if (callUuid) {
    await updateCallAttemptState(callId, "answered", { vobizCallUuid: callUuid });
  }

  const streamWss = buildAnswerStreamWssUrl(callId, elderId, Number.isFinite(attempt) ? attempt : 1);
  if (!streamWss) {
    return Response.json({ error: "GATEWAY_PUBLIC_WSS_URL not configured" }, { status: 503 });
  }

  const xml = buildVobizStreamAnswerXml({
    streamWssUrl: streamWss,
    statusCallbackUrl: vobizStatusCallbackUrl(),
  });
  return new Response(xml, {
    status: 200,
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}