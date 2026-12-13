import type { Elder, ProviderStatus } from "@/lib/types";
import {
  buildExotelCallPayload,
  buildMetaWhatsAppPayload,
  buildGeminiPolishPayload,
  buildOpenAIPolishPayload,
  buildTwilioCallPayload,
  buildTwilioWhatsAppPayload,
  twilioGreetingTwiml,
} from "./provider-payloads";
import { toE164 } from "@/lib/phone";
import { getSaharaEnv } from "@/lib/env";
import { isAllowedPhone } from "@/lib/server/allowed-phones";
import { metaWhatsAppConfigured, sendMetaWhatsApp } from "@/lib/server/whatsapp/client";
import { resolveTwilioWhatsAppCreds, sendTwilioWhatsApp, twilioWhatsAppConfigured } from "@/lib/server/whatsapp/twilio";
import { logMockLlmPolish, logMockTelephonyCall, logMockWhatsApp, logProviderEvent } from "./provider-events";
import { getGeminiSafetyTimeoutMs } from "@/lib/env";
import { summaryPassesBannedPhraseCheck, trimSummaryLines } from "./summary-copy-guard";
import { exotelApiConfigured, placeExotelIvrOutboundCall } from "@/lib/server/exotel/client";
import { exotelIvrFallbackEnabled, vobizFinaleGo } from "@/lib/server/exotel-ivr";
import { placeVobizOutboundCall } from "@/lib/server/vobiz/client";
import { PROVIDER_TIMEOUT_VOICE_MS } from "@/v4/server/fetch-with-timeout";

/**
 * Every external service is optional. A real provider is used only when all of its
 * env vars are set; otherwise a mock keeps the demo fully working offline.
 */
const env = (name: string) => (process.env[name] ?? "").trim();
const hasAll = (names: string[]) => names.every((n) => env(n).length > 0);

const TWILIO_BASE = ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN"];
const TWILIO_CALL = [...TWILIO_BASE, "TWILIO_CALL_FROM"];
const VOBIZ_CALL = ["VOBIZ_AUTH_ID", "VOBIZ_AUTH_TOKEN", "VOBIZ_FROM_NUMBER"];
const EXOTEL_CALL = ["EXOTEL_SID", "EXOTEL_API_KEY", "EXOTEL_API_TOKEN", "EXOTEL_CALLER_ID", "EXOTEL_APP_ID"];
const TWILIO_WA = [...TWILIO_BASE, "TWILIO_WHATSAPP_FROM"];
const META_WA = ["META_WHATSAPP_TOKEN", "META_WHATSAPP_PHONE_NUMBER_ID"];
const OPENAI = ["OPENAI_API_KEY"];
const GEMINI = ["GEMINI_API_KEY"];

const TIMEOUT_MS = PROVIDER_TIMEOUT_VOICE_MS;
const GEMINI_POLISH_TIMEOUT_MS = () => getGeminiSafetyTimeoutMs();

export function telephonyProvider(): "vobiz" | "twilio" | "exotel" | "exotel_ivr" | "mock" {
  if (hasAll(VOBIZ_CALL) && vobizFinaleGo()) return "vobiz";
  if (exotelIvrFallbackEnabled()) return "exotel_ivr";
  if (hasAll(VOBIZ_CALL)) return "vobiz";
  if (hasAll(TWILIO_CALL)) return "twilio";
  if (hasAll(EXOTEL_CALL)) return "exotel";
  return "mock";
}

export function whatsappProvider(): "twilio" | "meta" | "mock" {
  if (twilioWhatsAppConfigured()) return "twilio";
  if (hasAll(META_WA)) return "meta";
  return "mock";
}

export function llmProvider(): "gemini" | "openai" | "mock" {
  if (hasAll(GEMINI)) return "gemini";
  if (hasAll(OPENAI)) return "openai";
  return "mock";
}

export function providerStatuses(): ProviderStatus[] {
  const t = telephonyProvider();
  const w = whatsappProvider();
  const l = llmProvider();
  return [
    {
      kind: "telephony",
      label: "Phone calls",
      provider: t,
      demo: t === "mock" || (t === "exotel_ivr" && !exotelApiConfigured()),
      envVars:
        t === "vobiz"
          ? VOBIZ_CALL
          : t === "exotel" || t === "exotel_ivr"
            ? EXOTEL_CALL
            : TWILIO_CALL,
    },
    {
      kind: "whatsapp",
      label: "WhatsApp",
      provider: w,
      demo: w === "mock",
      envVars: w === "meta" ? META_WA : TWILIO_WA,
    },
    {
      kind: "llm",
      label: "Summary wording (LLM)",
      provider: l,
      demo: l === "mock",
      envVars: l === "gemini" ? GEMINI : OPENAI,
    },
  ];
}

export { toE164 } from "@/lib/phone";

function basicAuth(user: string, pass: string) {
  return `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
}

async function postForm(url: string, auth: string, form: Record<string, string>) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: auth, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form).toString(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json().catch(() => ({}));
}

export interface SendResult {
  provider: string;
  status: "simulated" | "sent" | "failed";
  error?: string;
  providerMessageId?: string;
  deliveryStage?: "sent" | "delivered" | "read";
}

export interface SendMeta {
  sessionId?: string;
  kind?: "summary" | "alert";
}

export interface SendWhatsAppOptions extends SendMeta {
  locale?: string;
  salutation?: string;
  quote?: string;
}

export async function sendWhatsApp(to: string, body: string, meta?: SendWhatsAppOptions): Promise<SendResult> {
  const provider = whatsappProvider();
  const recipient = toE164(to);
  const t0 = Date.now();
  const mode = getSaharaEnv().mode;

  if (mode === "demo") {
    console.info(`[sahara] (mock WhatsApp) to ${recipient}:\n${body}`);
    logMockWhatsApp(to, body, meta?.kind ?? "summary", meta?.sessionId);
    return { provider: "mock", status: "simulated" };
  }

  if (mode === "live" && !isAllowedPhone(recipient)) {
    const err = "Recipient not on SAHARA_ALLOWED_PHONES";
    console.warn(`[sahara] WhatsApp blocked for ${recipient}: ${err}`);
    return { provider, status: "failed", error: err };
  }

  if (provider === "mock") {
    console.info(`[sahara] (mock WhatsApp) to ${recipient}:\n${body}`);
    logMockWhatsApp(to, body, meta?.kind ?? "summary", meta?.sessionId);
    return { provider: "mock", status: "simulated" };
  }

  try {
    const { readSettings } = await import("@/v4/server/settings");
    const admin = readSettings();
    if (admin.killSwitches.whatsapp || admin.providerModes.whatsapp === "demo") {
      console.info("[sahara] (WhatsApp held by /admin kill switch or demo mode) to " + recipient + ":\n" + body);
      logMockWhatsApp(to, body, meta?.kind ?? "summary", meta?.sessionId);
      return { provider: "mock", status: "simulated" };
    }
    if (provider === "twilio") {
      const creds = resolveTwilioWhatsAppCreds();
      const wire = buildTwilioWhatsAppPayload(to, body, creds?.accountSid, creds?.from);
      const label = meta?.kind === "alert" ? "WhatsApp alert to family" : "WhatsApp summary to family";
      // Twilio is the live sender: bounded by TWILIO_WHATSAPP_TIMEOUT_MS (<= 3s). On any failure the
      // family card still shows the on-screen preview (simulated) so the demo never stalls.
      const sent = await sendTwilioWhatsApp(to, body, fetch, creds);
      logProviderEvent({
        kind: "whatsapp",
        label,
        provider,
        mode: "live",
        sessionId: meta?.sessionId,
        request: wire,
        response: sent.ok ? { status: 201, body: { sid: sent.providerMessageId, status: sent.status } } : undefined,
        error: sent.error,
        durationMs: Date.now() - t0,
      });
      if (!sent.ok) {
        console.warn("[sahara] Twilio WhatsApp failed - showing on-screen preview:", sent.error);
        logMockWhatsApp(to, body, meta?.kind ?? "summary", meta?.sessionId);
        return { provider: "mock", status: "simulated", error: sent.error };
      }
      return { provider, status: "sent", providerMessageId: sent.providerMessageId, deliveryStage: "sent" };
    }
    if (provider === "meta") {
      if (!metaWhatsAppConfigured()) {
        console.info(`[sahara] (mock WhatsApp — needs META_WHATSAPP_TOKEN) to ${recipient}:\n${body}`);
        logMockWhatsApp(to, body, meta?.kind ?? "summary", meta?.sessionId);
        return { provider: "mock", status: "simulated" };
      }
      const sent = await sendMetaWhatsApp(to, body, {
        kind: meta?.kind,
        locale: meta?.locale,
        salutation: meta?.salutation,
        quote: meta?.quote,
      });
      const wire = buildMetaWhatsAppPayload(to, body, env("META_WHATSAPP_PHONE_NUMBER_ID"), env("META_GRAPH_VERSION") || "v21.0");
      logProviderEvent({
        kind: "whatsapp",
        label: meta?.kind === "alert" ? "WhatsApp alert to family" : "WhatsApp summary to family",
        provider,
        mode: "live",
        sessionId: meta?.sessionId,
        request: { ...wire, body: sent.payloads.at(-1) ?? wire.body },
        response: sent.ok
          ? { status: 200, body: { messages: sent.providerMessageId ? [{ id: sent.providerMessageId }] : [] } }
          : undefined,
        error: sent.error,
        durationMs: Date.now() - t0,
      });
      if (!sent.ok) return { provider, status: "failed", error: sent.error };
      return { provider, status: "sent", providerMessageId: sent.providerMessageId, deliveryStage: "sent" };
    }
    console.info(`[sahara] (mock WhatsApp) to ${recipient}:\n${body}`);
    logMockWhatsApp(to, body, meta?.kind ?? "summary", meta?.sessionId);
    return { provider: "mock", status: "simulated" };
  } catch (err) {
    console.error(`[sahara] WhatsApp via ${provider} failed:`, (err as Error).message);
    return { provider, status: "failed", error: "WhatsApp delivery failed" };
  }
}

export interface CallResult {
  provider: string;
  placed: boolean;
  detail: string;
  /** Hindi wording of detail, for the Hindi UI. */
  detailHi?: string;
}

async function placeTwilioVoiceCall(elder: Elder, sessionId: string | null | undefined, t0: number): Promise<CallResult> {
  const provider = "twilio";
  const to = toE164(elder.phone);
  const sid = env("TWILIO_ACCOUNT_SID");
  const wire = buildTwilioCallPayload(elder, sid);
  const twiml = twilioGreetingTwiml(elder, true);
  const json = await postForm(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, basicAuth(sid, env("TWILIO_AUTH_TOKEN")), {
    To: to,
    From: env("TWILIO_CALL_FROM"),
    Twiml: twiml,
  });
  logProviderEvent({
    kind: "telephony",
    label: `Outbound call to ${elder.salutation}`,
    provider,
    mode: "live",
    sessionId,
    request: { ...wire, body: { ...(wire.body as Record<string, string>), Twiml: twiml } },
    response: { status: 201, body: json },
    durationMs: Date.now() - t0,
  });
  return { provider, placed: true, detail: `Twilio is calling ${to}.`, detailHi: `Twilio ${to} पर कॉल कर रहा है।` };
}

function twilioCallReady(): boolean {
  return hasAll(TWILIO_CALL);
}

/**
 * Places an outbound call using the configured primary telephony provider.
 * When Vobiz initiation fails (non-refusal), falls back to Twilio Voice TwiML if Twilio call env is set.
 */
export async function startCallWithFallback(elder: Elder, sessionId?: string | null): Promise<CallResult> {
  const provider = telephonyProvider();
  const to = toE164(elder.phone);
  try {
    const { assertPhoneAllowed } = await import("@/v4/server/allowlist");
    assertPhoneAllowed(to);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "phone_not_allowed";
    return {
      provider: telephonyProvider(),
      placed: false,
      detail: msg === "allowlist_empty" ? "Live mode needs an allow-list." : "Number not on allow-list.",
      detailHi: "इस नंबर पर कॉल की अनुमति नहीं है।",
    };
  }
  const t0 = Date.now();
  try {
    if (provider === "exotel_ivr") {
      const exo = await placeExotelIvrOutboundCall(elder, sessionId);
      if (!exo.ok && exo.refused) {
        return { provider: "exotel_ivr", placed: false, detail: exo.detail, detailHi: exo.detailHi };
      }
      return {
        provider: "exotel_ivr",
        placed: exo.placed,
        detail: exo.detail,
        detailHi: exo.detailHi,
      };
    }
    if (provider === "vobiz") {
      const vobiz = await placeVobizOutboundCall(elder, sessionId);
      if (vobiz.ok) {
        return {
          provider: "vobiz",
          placed: true,
          detail: vobiz.detail,
          detailHi: vobiz.detailHi,
        };
      }
      if (vobiz.refused) {
        return { provider: "vobiz", placed: false, detail: vobiz.detail, detailHi: vobiz.detailHi };
      }
      if (twilioCallReady()) {
        return placeTwilioVoiceCall(elder, sessionId, t0);
      }
      return {
        provider: "vobiz",
        placed: false,
        detail: vobiz.detail,
        detailHi: vobiz.detailHi,
      };
    }
    if (provider === "twilio") {
      return placeTwilioVoiceCall(elder, sessionId, t0);
    }
    if (provider === "exotel") {
      const sid = env("EXOTEL_SID");
      const host = env("EXOTEL_SUBDOMAIN") || "api.exotel.com";
      const wire = buildExotelCallPayload(elder, sid);
      wire.url = `https://${host}/v1/Accounts/${sid}/Calls/connect.json`;
      const json = await postForm(wire.url, basicAuth(env("EXOTEL_API_KEY"), env("EXOTEL_API_TOKEN")), wire.body as Record<string, string>);
      logProviderEvent({
        kind: "telephony",
        label: `Outbound call to ${elder.salutation}`,
        provider,
        mode: "live",
        sessionId,
        request: wire,
        response: { status: 200, body: json },
        durationMs: Date.now() - t0,
      });
      return { provider, placed: true, detail: `Exotel is calling ${to}.`, detailHi: `Exotel ${to} पर कॉल कर रहा है।` };
    }
    logMockTelephonyCall(elder, sessionId);
    return { provider: "mock", placed: false, detail: "Demo mode: the call runs in this browser.", detailHi: "डेमो मोड: कॉल इसी ब्राउज़र में चलती है।" };
  } catch (err) {
    console.error(`[sahara] call via ${provider} failed:`, (err as Error).message);
    return {
      provider,
      placed: false,
      detail: "Could not place a real call in time. Using the browser simulator.",
      detailHi: "असली कॉल समय पर नहीं लग सकी। ब्राउज़र सिम्युलेटर से कॉल चल रही है।",
    };
  }
}

export async function placeCall(elder: Elder, sessionId?: string | null): Promise<CallResult> {
  return startCallWithFallback(elder, sessionId);
}

function summaryLocaleHint(locale?: string): "hi" | "pa" | "en" {
  if (locale === "pa") return "pa";
  if (locale === "en-IN" || locale === "en") return "en";
  return "hi";
}

async function polishWithGemini(
  template: string,
  sessionId: string | undefined,
  locale: "hi" | "pa" | "en",
): Promise<string> {
  const key = env("GEMINI_API_KEY");
  const model = env("GEMINI_MODEL") || "gemini-3.5-flash-lite";
  const wire = buildGeminiPolishPayload(template, model, key, locale);
  const t0 = Date.now();
  try {
    const res = await fetch(wire.url, {
      method: "POST",
      headers: wire.headers,
      body: JSON.stringify(wire.body),
      signal: AbortSignal.timeout(GEMINI_POLISH_TIMEOUT_MS()),
    });
    if (res.status === 429 || res.status === 503 || !res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = trimSummaryLines(json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "");
    logProviderEvent({
      kind: "llm",
      label: "Summary wording polish",
      provider: "gemini",
      mode: "live",
      sessionId,
      request: { ...wire, headers: { ...wire.headers, "x-goog-api-key": "***" } },
      response: { status: res.status, body: json },
      durationMs: Date.now() - t0,
    });
    if (!text || !summaryPassesBannedPhraseCheck(text)) return template;
    return text;
  } catch (err) {
    console.warn("[sahara] Gemini polish failed, using template:", (err as Error).message);
    return template;
  }
}

async function polishWithOpenAi(template: string, sessionId: string | undefined): Promise<string> {
  const wire = buildOpenAIPolishPayload(template, env("OPENAI_MODEL") || "gpt-4o-mini", env("OPENAI_BASE_URL") || "https://api.openai.com/v1");
  const t0 = Date.now();
  try {
    const res = await fetch(wire.url, {
      method: "POST",
      headers: wire.headers,
      body: JSON.stringify(wire.body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = json.choices?.[0]?.message?.content?.trim();
    logProviderEvent({
      kind: "llm",
      label: "Summary wording polish",
      provider: "openai",
      mode: "live",
      sessionId,
      request: wire,
      response: { status: res.status, body: json },
      durationMs: Date.now() - t0,
    });
    return text || template;
  } catch (err) {
    console.warn("[sahara] LLM polish failed, using template:", (err as Error).message);
    return template;
  }
}

/** Optionally rewords the template summary; always falls back to the template. */
export async function polishSummary(template: string, sessionId?: string, locale?: string): Promise<string> {
  const provider = llmProvider();
  if (provider === "mock") {
    logMockLlmPolish(template, sessionId);
    return template;
  }
  if (provider === "gemini") return polishWithGemini(template, sessionId, summaryLocaleHint(locale));
  return polishWithOpenAi(template, sessionId);
}