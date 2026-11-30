import type { Elder, ProviderStatus } from "@/lib/types";
import {
  buildExotelCallPayload,
  buildMetaWhatsAppPayload,
  buildOpenAIPolishPayload,
  buildTwilioCallPayload,
  buildTwilioWhatsAppPayload,
  twilioGreetingTwiml,
} from "./provider-payloads";
import { logMockLlmPolish, logMockTelephonyCall, logMockWhatsApp, logProviderEvent } from "./provider-events";

/**
 * Every external service is optional. A real provider is used only when all of its
 * env vars are set; otherwise a mock keeps the demo fully working offline.
 */
const env = (name: string) => (process.env[name] ?? "").trim();
const hasAll = (names: string[]) => names.every((n) => env(n).length > 0);

const TWILIO_BASE = ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN"];
const TWILIO_CALL = [...TWILIO_BASE, "TWILIO_CALL_FROM"];
const EXOTEL_CALL = ["EXOTEL_SID", "EXOTEL_API_KEY", "EXOTEL_API_TOKEN", "EXOTEL_CALLER_ID", "EXOTEL_APP_ID"];
const TWILIO_WA = [...TWILIO_BASE, "TWILIO_WHATSAPP_FROM"];
const META_WA = ["META_WHATSAPP_TOKEN", "META_WHATSAPP_PHONE_NUMBER_ID"];
const OPENAI = ["OPENAI_API_KEY"];

const TIMEOUT_MS = 10_000;

export function telephonyProvider(): "twilio" | "exotel" | "mock" {
  if (hasAll(TWILIO_CALL)) return "twilio";
  if (hasAll(EXOTEL_CALL)) return "exotel";
  return "mock";
}

export function whatsappProvider(): "twilio" | "meta" | "mock" {
  if (hasAll(TWILIO_WA)) return "twilio";
  if (hasAll(META_WA)) return "meta";
  return "mock";
}

export function llmProvider(): "openai" | "mock" {
  return hasAll(OPENAI) ? "openai" : "mock";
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
      demo: t === "mock",
      envVars: t === "exotel" ? EXOTEL_CALL : TWILIO_CALL,
    },
    {
      kind: "whatsapp",
      label: "WhatsApp",
      provider: w,
      demo: w === "mock",
      envVars: w === "meta" ? META_WA : TWILIO_WA,
    },
    { kind: "llm", label: "Summary wording (LLM)", provider: l, demo: l === "mock", envVars: OPENAI },
  ];
}

/** "+91 98350-41267" / "9835041267" -> "+919835041267". */
export function toE164(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  return `+${digits}`;
}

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
}

export interface SendMeta {
  sessionId?: string;
  kind?: "summary" | "alert";
}

export async function sendWhatsApp(to: string, body: string, meta?: SendMeta): Promise<SendResult> {
  const provider = whatsappProvider();
  const recipient = toE164(to);
  const t0 = Date.now();
  try {
    if (provider === "twilio") {
      const sid = env("TWILIO_ACCOUNT_SID");
      const wire = buildTwilioWhatsAppPayload(to, body, sid);
      const json = await postForm(
        wire.url,
        basicAuth(sid, env("TWILIO_AUTH_TOKEN")),
        wire.body as Record<string, string>,
      );
      logProviderEvent({
        kind: "whatsapp",
        label: meta?.kind === "alert" ? "WhatsApp alert to family" : "WhatsApp summary to family",
        provider,
        mode: "live",
        sessionId: meta?.sessionId,
        request: wire,
        response: { status: 201, body: json },
        durationMs: Date.now() - t0,
      });
      return { provider, status: "sent" };
    }
    if (provider === "meta") {
      const wire = buildMetaWhatsAppPayload(to, body, env("META_WHATSAPP_PHONE_NUMBER_ID"), env("META_GRAPH_VERSION") || "v21.0");
      const res = await fetch(wire.url, {
        method: "POST",
        headers: wire.headers,
        body: JSON.stringify(wire.body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 200)}`);
      const json = JSON.parse(text || "{}");
      logProviderEvent({
        kind: "whatsapp",
        label: meta?.kind === "alert" ? "WhatsApp alert to family" : "WhatsApp summary to family",
        provider,
        mode: "live",
        sessionId: meta?.sessionId,
        request: wire,
        response: { status: res.status, body: json },
        durationMs: Date.now() - t0,
      });
      return { provider, status: "sent" };
    }
    console.info(`[sahara] (mock WhatsApp) to ${recipient}:\n${body}`);
    logMockWhatsApp(to, body, meta?.kind ?? "summary", meta?.sessionId);
    return { provider: "mock", status: "simulated" };
  } catch (err) {
    console.error(`[sahara] WhatsApp via ${provider} failed:`, (err as Error).message);
    return { provider, status: "failed", error: (err as Error).message };
  }
}

export interface CallResult {
  provider: string;
  placed: boolean;
  detail: string;
  /** Hindi wording of detail, for the Hindi UI. */
  detailHi?: string;
}

export async function placeCall(elder: Elder, sessionId?: string | null): Promise<CallResult> {
  const provider = telephonyProvider();
  const to = toE164(elder.phone);
  const t0 = Date.now();
  try {
    if (provider === "twilio") {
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
    const msg = (err as Error).message;
    return {
      provider,
      placed: false,
      detail: `Could not place a real call (${msg}). Using the browser simulator.`,
      detailHi: `असली कॉल नहीं लग सकी (${msg})। ब्राउज़र सिम्युलेटर से कॉल चल रही है।`,
    };
  }
}

/** Optionally rewords the template summary; always falls back to the template. */
export async function polishSummary(template: string, sessionId?: string): Promise<string> {
  if (llmProvider() !== "openai") {
    logMockLlmPolish(template, sessionId);
    return template;
  }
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