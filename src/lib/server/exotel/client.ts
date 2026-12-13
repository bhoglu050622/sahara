import type { Elder } from "@/lib/types";
import { toE164 } from "@/lib/phone";
import { getSaharaEnv } from "@/lib/env";
import { isAllowedPhone } from "@/lib/server/allowed-phones";
import { buildExotelCallPayload } from "@/lib/server/provider-payloads";
import { logProviderEvent } from "@/lib/server/provider-events";
import { mockSyntheticResponse } from "@/lib/server/provider-payloads";
import { exotelIvrFallbackEnabled, exotelIvrSkippedReason } from "@/lib/server/exotel-ivr";
import { PROVIDER_TIMEOUT_VOICE_MS } from "@/v4/server/fetch-with-timeout";

const env = (name: string) => (process.env[name] ?? "").trim();
const EXOTEL_CALL = ["EXOTEL_SID", "EXOTEL_API_KEY", "EXOTEL_API_TOKEN", "EXOTEL_CALLER_ID", "EXOTEL_APP_ID"] as const;

export function exotelApiConfigured(): boolean {
  return EXOTEL_CALL.every((n) => env(n).length > 0);
}

export function exotelIvrWebhookUrl(): string {
  const web = (env("SAHARA_WEB_URL") || env("WEB_INTERNAL_URL") || "https://sahara.example").replace(/\/$/, "");
  return `${web}/api/webhooks/exotel`;
}

export type PlaceExotelIvrResult =
  | { ok: true; placed: true; callSid: string; detail: string; detailHi: string }
  | { ok: false; placed: false; refused?: boolean; detail: string; detailHi: string };

/** Outbound Exotel connect.json → applet passes through to keypad IVR webhook (fake when keys missing). */
export async function placeExotelIvrOutboundCall(elder: Elder, sessionId?: string | null): Promise<PlaceExotelIvrResult> {
  const skipped = exotelIvrSkippedReason();
  if (skipped === "vobiz_finale_go") {
    return {
      ok: false,
      placed: false,
      detail: "Vobiz finale is GO — Exotel keypad IVR fallback skipped.",
      detailHi: "Vobiz GO है — Exotel कीपैड IVR फ़ॉलबैक बंद।",
    };
  }
  if (!exotelIvrFallbackEnabled()) {
    return {
      ok: false,
      placed: false,
      detail: "Exotel keypad IVR fallback is disabled.",
      detailHi: "Exotel कीपैड IVR फ़ॉलबैक बंद है।",
    };
  }

  const to = toE164(elder.phone);
  const mode = getSaharaEnv().mode;
  if (mode === "live" && !isAllowedPhone(to)) {
    return {
      ok: false,
      placed: false,
      refused: true,
      detail: "This phone is not on SAHARA_ALLOWED_PHONES.",
      detailHi: "यह नंबर allow-list पर नहीं है।",
    };
  }

  const sid = env("EXOTEL_SID") || "exo_demo_sid";
  const wire = buildExotelCallPayload(elder, sid);
  const appId = env("EXOTEL_APP_ID") || "123456";
  const callerId = env("EXOTEL_CALLER_ID") || "0XXXXXXXXXX";
  const passthruUrl = exotelIvrWebhookUrl();
  const body = {
    From: to,
    CallerId: callerId,
    Url: `http://my.exotel.com/${sid}/exoml/start_voice/${appId}`,
    CustomField: JSON.stringify({ elderId: elder.id, ivr: "keypad", passthru: passthruUrl }),
  };

  const synthetic = mockSyntheticResponse("exotel");
  const callSid = ((synthetic.body as { Call?: { Sid?: string } }).Call?.Sid ?? `exo-ivr-${Date.now()}`) as string;

  if (!exotelApiConfigured()) {
    logProviderEvent({
      kind: "telephony",
      label: `Exotel keypad IVR · ${elder.salutation}`,
      provider: "exotel",
      mode: "mock",
      sessionId,
      request: { ...wire, url: wire.url, body },
      response: synthetic,
      durationMs: 12,
      error: "needs key: EXOTEL_SID, EXOTEL_API_KEY, EXOTEL_API_TOKEN, EXOTEL_CALLER_ID, EXOTEL_APP_ID",
    });
    return {
      ok: true,
      placed: true,
      callSid,
      detail: "Keypad call · simulated Exotel IVR (needs EXOTEL_* keys for PSTN).",
      detailHi: "कीपैड कॉल · Exotel IVR सिम्युलेटेड (असली कॉल के लिए EXOTEL_* चाहिए)।",
    };
  }

  const host = env("EXOTEL_SUBDOMAIN") || "api.exotel.com";
  const url = `https://${host}/v1/Accounts/${sid}/Calls/connect.json`;
  const auth = `Basic ${Buffer.from(`${env("EXOTEL_API_KEY")}:${env("EXOTEL_API_TOKEN")}`).toString("base64")}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(body).toString(),
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_VOICE_MS),
    });
    const json = await res.json().catch(() => ({}));
    logProviderEvent({
      kind: "telephony",
      label: `Exotel keypad IVR · ${elder.salutation}`,
      provider: "exotel",
      mode: "live",
      sessionId,
      request: { ...wire, url, body },
      response: { status: res.status, body: json },
      durationMs: 0,
    });
    if (!res.ok) {
      return {
        ok: false,
        placed: false,
        detail: `Exotel connect failed (${res.status}).`,
        detailHi: `Exotel कॉल नहीं लगी (${res.status})।`,
      };
    }
    const liveSid = (json as { Call?: { Sid?: string } }).Call?.Sid ?? callSid;
    return {
      ok: true,
      placed: true,
      callSid: liveSid,
      detail: `Keypad call · Exotel is ringing ${to}.`,
      detailHi: `कीपैड कॉल · Exotel ${to} पर बज रहा है।`,
    };
  } catch (err) {
    const msg = (err as Error).message;
    return {
      ok: false,
      placed: false,
      detail: `Exotel request failed: ${msg}`,
      detailHi: `Exotel विफल: ${msg}`,
    };
  }
}