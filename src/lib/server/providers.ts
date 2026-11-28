import type { Elder, ProviderStatus } from "@/lib/types";
import { salutationDeva } from "@/lib/conversation/language";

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

export async function sendWhatsApp(to: string, body: string): Promise<SendResult> {
  const provider = whatsappProvider();
  const recipient = toE164(to);
  try {
    if (provider === "twilio") {
      const sid = env("TWILIO_ACCOUNT_SID");
      const from = env("TWILIO_WHATSAPP_FROM");
      await postForm(
        `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
        basicAuth(sid, env("TWILIO_AUTH_TOKEN")),
        { From: from.startsWith("whatsapp:") ? from : `whatsapp:${from}`, To: `whatsapp:${recipient}`, Body: body },
      );
      return { provider, status: "sent" };
    }
    if (provider === "meta") {
      const version = env("META_GRAPH_VERSION") || "v21.0";
      const res = await fetch(`https://graph.facebook.com/${version}/${env("META_WHATSAPP_PHONE_NUMBER_ID")}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${env("META_WHATSAPP_TOKEN")}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", to: recipient.replace("+", ""), type: "text", text: { body } }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
      return { provider, status: "sent" };
    }
    console.info(`[sahara] (mock WhatsApp) to ${recipient}:\n${body}`);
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
}

export async function placeCall(elder: Elder): Promise<CallResult> {
  const provider = telephonyProvider();
  const to = toE164(elder.phone);
  try {
    if (provider === "twilio") {
      const sid = env("TWILIO_ACCOUNT_SID");
      const greeting = `नमस्ते ${salutationDeva(elder.salutation)}, मैं सहारा बोल रही हूँ। आज के दस मिनट की कसरत करें?`;
      await postForm(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, basicAuth(sid, env("TWILIO_AUTH_TOKEN")), {
        To: to,
        From: env("TWILIO_CALL_FROM"),
        Twiml: `<Response><Say language="hi-IN">${greeting}</Say></Response>`,
      });
      return { provider, placed: true, detail: `Twilio is calling ${to}.` };
    }
    if (provider === "exotel") {
      const sid = env("EXOTEL_SID");
      const host = env("EXOTEL_SUBDOMAIN") || "api.exotel.com";
      await postForm(`https://${host}/v1/Accounts/${sid}/Calls/connect.json`, basicAuth(env("EXOTEL_API_KEY"), env("EXOTEL_API_TOKEN")), {
        From: to,
        CallerId: env("EXOTEL_CALLER_ID"),
        Url: `http://my.exotel.com/${sid}/exoml/start_voice/${env("EXOTEL_APP_ID")}`,
      });
      return { provider, placed: true, detail: `Exotel is calling ${to}.` };
    }
    return { provider: "mock", placed: false, detail: "Demo mode: the call runs in this browser." };
  } catch (err) {
    console.error(`[sahara] call via ${provider} failed:`, (err as Error).message);
    return { provider, placed: false, detail: `Could not place a real call (${(err as Error).message}). Using the browser simulator.` };
  }
}

/** Optionally rewords the template summary; always falls back to the template. */
export async function polishSummary(template: string): Promise<string> {
  if (llmProvider() !== "openai") return template;
  try {
    const base = env("OPENAI_BASE_URL") || "https://api.openai.com/v1";
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env("OPENAI_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: env("OPENAI_MODEL") || "gpt-4o-mini",
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "You rewrite a daily WhatsApp update for an Indian family about their elder's home exercise session. Write warm, short Hinglish (Roman script), max 4 lines. Keep every fact, number and pain word exactly. Never add medical advice. Keep the last signature line unchanged.",
          },
          { role: "user", content: template },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = json.choices?.[0]?.message?.content?.trim();
    return text || template;
  } catch (err) {
    console.warn("[sahara] LLM polish failed, using template:", (err as Error).message);
    return template;
  }
}
