import { decryptProviderConfig } from "@/v4/server/vault";
import { toE164 } from "@/lib/phone";
import { isAllowedPhone } from "@/lib/server/allowed-phones";
import { getSaharaEnv } from "@/lib/env";

/**
 * Twilio WhatsApp (Sandbox or a production sender) alongside the Meta Cloud API.
 *
 * Credentials: env wins (TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_WHATSAPP_FROM), otherwise the
 * encrypted /admin vault entry for "whatsapp" (accountSid + authToken + fromNumber).
 * Secrets are never logged or returned from here except to the Twilio request itself.
 */

/** Twilio WhatsApp sends from Vercel regularly take >2.5 s; 8 s avoids false whatsapp_send_failed on OTP. */
export const TWILIO_WHATSAPP_TIMEOUT_MS = 8_000;
export const TWILIO_API_BASE = "https://api.twilio.com/2010-04-01";
export const TWILIO_SANDBOX_FROM = "whatsapp:+14155238886";

export type TwilioWhatsAppCreds = {
  accountSid: string;
  authToken: string;
  /** Always "whatsapp:+E164". */
  from: string;
  /** Optional demo recipient (E.164) used when no recipient is supplied. */
  defaultRecipient?: string;
};

const env = (name: string) => (process.env[name] ?? "").trim();

/** "+91 9876543210" | "whatsapp:+919876543210" -> "whatsapp:+919876543210". */
export function toWhatsAppAddress(phone: string): string {
  const bare = phone.trim().replace(/^whatsapp:/i, "");
  return "whatsapp:" + toE164(bare);
}

export function resolveTwilioWhatsAppCreds(): TwilioWhatsAppCreds | null {
  const accountSid = env("TWILIO_ACCOUNT_SID");
  const authToken = env("TWILIO_AUTH_TOKEN");
  const from = env("TWILIO_WHATSAPP_FROM");
  if (accountSid && authToken && from) {
    const dr = env("TWILIO_WHATSAPP_DEFAULT_TO");
    return { accountSid, authToken, from: toWhatsAppAddress(from), defaultRecipient: dr ? toE164(dr) : undefined };
  }
  try {
    const v = decryptProviderConfig("whatsapp");
    if (v && v.providerMode !== "meta" && v.accountSid && v.authToken && v.fromNumber) {
      return {
        accountSid: v.accountSid,
        authToken: v.authToken,
        from: toWhatsAppAddress(v.fromNumber),
        defaultRecipient: v.defaultRecipient ? toE164(v.defaultRecipient) : undefined,
      };
    }
  } catch {
    /* vault unavailable */
  }
  return null;
}

export function twilioWhatsAppConfigured(): boolean {
  return resolveTwilioWhatsAppCreds() !== null;
}

/** Live mode + allowlisted recipient + Twilio configured. */
export function shouldSendTwilioWhatsApp(to: string): boolean {
  if (getSaharaEnv().mode !== "live") return false;
  if (!twilioWhatsAppConfigured()) return false;
  return isAllowedPhone(to);
}

export function twilioMessagesUrl(accountSid: string): string {
  return TWILIO_API_BASE + "/Accounts/" + encodeURIComponent(accountSid) + "/Messages.json";
}

export function twilioAccountUrl(accountSid: string): string {
  return TWILIO_API_BASE + "/Accounts/" + encodeURIComponent(accountSid) + ".json";
}

export function twilioBasicAuth(accountSid: string, authToken: string): string {
  return "Basic " + Buffer.from(accountSid + ":" + authToken).toString("base64");
}

/** The exact form fields posted to Twilio (no secrets in here). */
export function buildTwilioWhatsAppForm(to: string, body: string, from: string): Record<string, string> {
  return { From: toWhatsAppAddress(from), To: toWhatsAppAddress(to), Body: body };
}

export type TwilioSendResult = {
  ok: boolean;
  providerMessageId?: string;
  status?: string;
  error?: string;
  /** Twilio HTTP status (0 = timeout / network) and numeric Twilio error code, safe to log. */
  httpStatus?: number;
  twilioCode?: number;
  /** What was posted, secrets excluded. */
  request: { url: string; form: Record<string, string> };
};

export async function sendTwilioWhatsApp(
  to: string,
  body: string,
  fetchImpl: typeof fetch = fetch,
  creds: TwilioWhatsAppCreds | null = resolveTwilioWhatsAppCreds(),
): Promise<TwilioSendResult> {
  const recipient = to.trim() || creds?.defaultRecipient || "";
  if (!creds || !recipient) {
    return { ok: false, error: "Twilio WhatsApp not configured", request: { url: "", form: {} } };
  }
  const url = twilioMessagesUrl(creds.accountSid);
  const form = buildTwilioWhatsAppForm(recipient, body, creds.from);
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: {
        Authorization: twilioBasicAuth(creds.accountSid, creds.authToken),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(form).toString(),
      signal: AbortSignal.timeout(TWILIO_WHATSAPP_TIMEOUT_MS),
    });
    const text = await res.text();
    if (!res.ok) {
      let twilioCode: number | undefined;
      try {
        const c = (JSON.parse(text) as { code?: unknown }).code;
        if (typeof c === "number") twilioCode = c;
      } catch {
        /* non-JSON body */
      }
      return { ok: false, httpStatus: res.status, twilioCode, error: "Twilio HTTP " + res.status + " " + text.slice(0, 160), request: { url, form } };
    }
    const json = JSON.parse(text || "{}") as { sid?: string; status?: string };
    return { ok: true, providerMessageId: json.sid, status: json.status, request: { url, form } };
  } catch {
    return { ok: false, httpStatus: 0, error: "Twilio WhatsApp send timed out or failed", request: { url, form } };
  }
}

/**
 * Zero-cost, read-only credential check: GET /Accounts/{sid}.json. Never sends a message.
 */
export async function probeTwilioAccount(
  accountSid: string,
  authToken: string,
  fetchImpl: typeof fetch = fetch,
  started: number = Date.now(),
): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  const res = await fetchImpl(twilioAccountUrl(accountSid), {
    method: "GET",
    headers: { Authorization: twilioBasicAuth(accountSid, authToken) },
    signal: AbortSignal.timeout(8_000),
  });
  const latencyMs = Date.now() - started;
  if (!res.ok) return { ok: false, latencyMs, message: "Twilio HTTP " + res.status };
  const body = (await res.json().catch(() => ({}))) as { status?: string; type?: string };
  if (body.status && body.status !== "active") {
    return { ok: false, latencyMs, message: "Twilio account " + body.status };
  }
  return {
    ok: true,
    latencyMs,
    message: "Twilio WhatsApp authenticated (account " + (body.status ?? "active") + (body.type ? ", " + body.type : "") + ")",
  };
}
