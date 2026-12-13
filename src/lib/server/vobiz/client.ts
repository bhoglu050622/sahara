import { randomUUID } from "node:crypto";
import type { Elder } from "@/lib/types";
import { getSaharaEnv } from "@/lib/env";
import { toE164 } from "@/lib/phone";
import { isAllowedPhone } from "@/lib/server/allowed-phones";
import { createCallAttempt, updateCallAttemptState } from "@/lib/server/call-attempts";
import { buildVobizCallPayload } from "@/lib/server/provider-payloads";
import { logProviderEvent } from "@/lib/server/provider-events";
import { buildSignedVobizStreamQuery, publicVobizStreamWssUrl } from "@/lib/server/vobiz/stream-url";
import { PROVIDER_TIMEOUT_VOICE_MS } from "@/v4/server/fetch-with-timeout";
import { decryptProviderConfig } from "@/v4/server/vault";

const env = (name: string) => (process.env[name] ?? "").trim();
const TIMEOUT_MS = PROVIDER_TIMEOUT_VOICE_MS;

type VobizCreds = { authId: string; token: string; from: string };

/** Env vars win; otherwise the encrypted /admin vault entry (authId, authToken, fromNumber). */
export function resolveVobizCreds(): VobizCreds | null {
  const authId = env("VOBIZ_AUTH_ID");
  const token = env("VOBIZ_AUTH_TOKEN");
  const from = env("VOBIZ_FROM_NUMBER");
  if (authId && token && from) return { authId, token, from };
  try {
    const v = decryptProviderConfig("vobiz");
    if (v?.authId && v.authToken && (v.fromNumber || from)) {
      return { authId: v.authId, token: v.authToken, from: v.fromNumber || from };
    }
  } catch {
    /* vault unavailable */
  }
  return null;
}

export function vobizConfigured(): boolean {
  return resolveVobizCreds() !== null;
}

function webPublicBase(): string {
  const vercel = env("VERCEL_URL");
  const base = env("SAHARA_WEB_URL") || (vercel ? `https://${vercel}` : "http://127.0.0.1:44320");
  return base.replace(/\/$/, "");
}

function vobizApiBase(authId: string): string {
  return `https://api.vobiz.ai/api/v1/Account/${encodeURIComponent(authId)}`;
}

export type PlaceVobizCallResult =
  | { ok: true; callId: string; vobizRequestUuid: string; detail: string; detailHi: string }
  | { ok: false; refused: true; detail: string; detailHi: string }
  | { ok: false; refused: false; detail: string; detailHi: string; error?: string };

export async function placeVobizOutboundCall(elder: Elder, sessionId?: string | null): Promise<PlaceVobizCallResult> {
  const to = toE164(elder.phone);
  const mode = getSaharaEnv().mode;

  if (mode === "live" && !isAllowedPhone(to)) {
    return {
      ok: false,
      refused: true,
      detail: `Refused: ${to} is not on SAHARA_ALLOWED_PHONES.`,
      detailHi: `रोक दिया: ${to} अनुमत सूची में नहीं है।`,
    };
  }

  const callId = sessionId ?? randomUUID();
  const attemptNumber = 1;
  const signed = buildSignedVobizStreamQuery({ callId, elderId: elder.id, attempt: attemptNumber });
  const gatewayWss = env("GATEWAY_PUBLIC_WSS_URL");
  if (!gatewayWss) {
    return {
      ok: false,
      refused: false,
      detail: "GATEWAY_PUBLIC_WSS_URL is not set — cannot stream to the voice gateway.",
      detailHi: "GATEWAY_PUBLIC_WSS_URL सेट नहीं — गेटवे पर स्ट्रीम नहीं चल सकती।",
      error: "missing GATEWAY_PUBLIC_WSS_URL",
    };
  }

  const web = webPublicBase();
  const answerUrl = `${web}/api/webhooks/vobiz/answer?callId=${encodeURIComponent(callId)}&elderId=${encodeURIComponent(elder.id)}&attempt=${attemptNumber}`;
  const hangupUrl = `${web}/api/webhooks/vobiz`;
  const ringUrl = hangupUrl;
  const streamWss = publicVobizStreamWssUrl(gatewayWss, signed);
  await createCallAttempt({ id: callId, elderId: elder.id, toE164: to, attemptNumber });

  const creds = resolveVobizCreds();
  if (!creds) {
    const wire = buildVobizCallPayload(elder, {
      answerUrl,
      hangupUrl,
      ringUrl,
      from: env("VOBIZ_FROM_NUMBER") || "+91XXXXXXXXXX",
      streamWssForLog: streamWss,
    });
    logProviderEvent({
      kind: "telephony",
      label: `Outbound call to ${elder.salutation} (Vobiz · needs key)`,
      provider: "vobiz",
      mode: "mock",
      sessionId: callId,
      request: wire,
      referenceXml: wire.referenceXml,
      response: { status: 200, body: { message: "Call fired (simulated)", request_uuid: `mock-${callId.slice(0, 8)}` } },
      durationMs: 12,
    });
    return {
      ok: false,
      refused: false,
      detail: "Vobiz keys missing: wire request logged in the event rail (demo).",
      detailHi: "Vobiz कुंजी नहीं: इवेंट रेल में वायर लॉग (डेमो)।",
      error: "needs key VOBIZ_AUTH_ID VOBIZ_AUTH_TOKEN VOBIZ_FROM_NUMBER",
    };
  }

  const { authId, token, from } = creds;
  const wire = buildVobizCallPayload(elder, { answerUrl, hangupUrl, ringUrl, from, streamWssForLog: streamWss });
  const t0 = Date.now();

  try {
    const body = wire.body as Record<string, string>;
    const res = await fetch(`${vobizApiBase(authId)}/Call/`, {
      method: "POST",
      headers: {
        "X-Auth-ID": authId,
        "X-Auth-Token": token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const json = (await res.json().catch(() => ({}))) as { request_uuid?: string; message?: string };
    logProviderEvent({
      kind: "telephony",
      label: `Outbound call to ${elder.salutation} (Vobiz L0)`,
      provider: "vobiz",
      mode: mode === "live" ? "live" : "mock",
      sessionId: callId,
      request: wire,
      referenceXml: wire.referenceXml,
      response: { status: res.status, body: json },
      durationMs: Date.now() - t0,
      error: res.ok ? undefined : `HTTP ${res.status}`,
    });
    if (!res.ok) {
      await updateCallAttemptState(callId, "failed");
      return {
        ok: false,
        refused: false,
        detail: `Vobiz refused the call (${res.status}).`,
        detailHi: `Vobiz ने कॉल मना कर दी (${res.status})।`,
        error: String(res.status),
      };
    }
    const uuid = json.request_uuid ?? callId;
    await updateCallAttemptState(callId, "queued", { vobizCallUuid: uuid });
    return {
      ok: true,
      callId,
      vobizRequestUuid: uuid,
      detail: `Live call · test number. Vobiz is ringing ${to}.`,
      detailHi: `लाइव कॉल · टेस्ट नंबर। Vobiz ${to} पर घंटी बजा रहा है।`,
    };
  } catch (err) {
    await updateCallAttemptState(callId, "failed");
    const msg = (err as Error).message;
    return {
      ok: false,
      refused: false,
      detail: `Could not reach Vobiz (${msg}).`,
      detailHi: `Vobiz तक नहीं पहुँच सके (${msg})।`,
      error: msg,
    };
  }
}

export function buildAnswerStreamWssUrl(callId: string, elderId: string, attempt: number): string | null {
  const gatewayWss = env("GATEWAY_PUBLIC_WSS_URL");
  if (!gatewayWss) return null;
  const signed = buildSignedVobizStreamQuery({ callId, elderId, attempt });
  return publicVobizStreamWssUrl(gatewayWss, signed);
}

export function vobizStatusCallbackUrl(): string {
  const web = webPublicBase();
  return `${web}/api/webhooks/vobiz?stream=1`;
}