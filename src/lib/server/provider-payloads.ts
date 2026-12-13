import type { Elder } from "@/lib/types";
import { salutationDeva } from "@/lib/conversation/language";
import { toE164 } from "./providers";

export type PayloadFormat = "json" | "form" | "xml";

export interface WireRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  contentType: string;
  body: string | Record<string, unknown>;
  format: PayloadFormat;
}

export interface WireVariant {
  provider: "twilio" | "exotel" | "vobiz" | "meta" | "openai";
  label: string;
  request: WireRequest;
}

const REDACT = "***";

export function twilioGreetingTwiml(elder: Elder, gather = true): string {
  const greet = `नमस्ते ${salutationDeva(elder.salutation)}, मैं सहारा बोल रही हूँ। आज के दस मिनट की कसरत करें?`;
  if (!gather) return `<Response><Say language="hi-IN">${escapeXml(greet)}</Say></Response>`;
  return `<Response>
  <Say language="hi-IN">${escapeXml(greet)}</Say>
  <Gather input="speech dtmf" language="hi-IN" speechTimeout="auto" numDigits="1" timeout="8" action="/webhooks/twilio/gather">
    <Say language="hi-IN">Haan ke liye 1 dabaiye, na ke liye 2.</Say>
  </Gather>
  <Say language="hi-IN">Aap wahan hain? Main phir call karungi. Namaste.</Say>
  <Hangup/>
</Response>`.replace(/\n\s+/g, "");
}

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function buildTwilioCallPayload(elder: Elder, accountSid = "ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"): WireRequest {
  const to = toE164(elder.phone);
  return {
    method: "POST",
    url: `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Calls.json`,
    headers: { Authorization: `Basic ${REDACT}` },
    contentType: "application/x-www-form-urlencoded",
    format: "form",
    body: {
      To: to,
      From: "+91XXXXXXXXXX",
      Twiml: twilioGreetingTwiml(elder, true),
    },
  };
}

export function buildVobizCallPayload(
  elder: Elder,
  opts: {
    answerUrl: string;
    hangupUrl: string;
    ringUrl: string;
    from: string;
    streamWssForLog: string;
  },
): WireRequest & { referenceXml: string } {
  const to = toE164(elder.phone);
  const body = {
    from: toE164(opts.from).replace(/^\+/, ""),
    to: to.replace(/^\+/, ""),
    answer_url: opts.answerUrl,
    answer_method: "POST",
    hangup_url: opts.hangupUrl,
    hangup_method: "POST",
    ring_url: opts.ringUrl,
    ring_method: "POST",
    time_limit: "1800",
    caller_name: "Sahara",
  };
  const referenceXml = `<?xml version="1.0" encoding="UTF-8"?><Response><Stream bidirectional="true" keepCallAlive="true" contentType="audio/x-mulaw;rate=8000">${opts.streamWssForLog}</Stream></Response>`;
  const authId = "MA_XXXXXX";
  return {
    method: "POST",
    url: `https://api.vobiz.ai/api/v1/Account/${authId}/Call/`,
    headers: { "X-Auth-ID": REDACT, "X-Auth-Token": REDACT, "Content-Type": "application/json" },
    contentType: "application/json",
    format: "json",
    body,
    referenceXml,
  };
}

export function buildExotelCallPayload(elder: Elder, sid = "your_exotel_sid"): WireRequest {
  const to = toE164(elder.phone);
  return {
    method: "POST",
    url: `https://api.exotel.com/v1/Accounts/${sid}/Calls/connect.json`,
    headers: { Authorization: `Basic ${REDACT}` },
    contentType: "application/x-www-form-urlencoded",
    format: "form",
    body: {
      From: to,
      CallerId: "0XXXXXXXXXX",
      Url: `http://my.exotel.com/${sid}/exoml/start_voice/123456`,
      CustomField: JSON.stringify({ elderId: elder.id, salutation: elder.salutation }),
    },
  };
}

/** Reference ExoML for the keypad IVR applet (pre-rendered clips + Gather). */
export function exotelExomlReference(elder: Elder): string {
  const web = "https://sahara.example";
  const action = `${web}/api/webhooks/exotel?elderId=${encodeURIComponent(elder.id)}`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Play>${web}/clips/hi/greeting.open.mp3</Play>
  <Gather action="${action}" numDigits="1" timeout="12">
    <Play>${web}/clips/hi/keypad.yesno.mp3</Play>
  </Gather>
  <Play>${web}/clips/hi/keypad.pain.mp3</Play>
  <Say language="hi-IN">Dard ho to 2, rukna ho to 9 dabaiye.</Say>
</Response>`;
}

export function buildTwilioWhatsAppPayload(
  to: string,
  body: string,
  accountSid = "ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  from = "whatsapp:+14155238886",
): WireRequest {
  const recipient = toE164(to.replace(/^whatsapp:/i, ""));
  return {
    method: "POST",
    url: `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    headers: { Authorization: `Basic ${REDACT}` },
    contentType: "application/x-www-form-urlencoded",
    format: "form",
    body: {
      From: from.startsWith("whatsapp:") ? from : "whatsapp:" + from,
      To: `whatsapp:${recipient}`,
      Body: body,
    },
  };
}

export function buildMetaWhatsAppPayload(to: string, body: string, phoneNumberId = "123456789012345", version = "v21.0"): WireRequest {
  const digits = toE164(to).replace("+", "");
  return {
    method: "POST",
    url: `https://graph.facebook.com/${version}/${phoneNumberId}/messages`,
    headers: { Authorization: `Bearer ${REDACT}`, "Content-Type": "application/json" },
    contentType: "application/json",
    format: "json",
    body: {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: digits,
      type: "text",
      text: { preview_url: false, body },
    },
  };
}

export function buildGeminiPolishPayload(
  template: string,
  model = "gemini-3.5-flash-lite",
  apiKey = REDACT,
  locale: "hi" | "pa" | "en" = "hi",
): WireRequest {
  const langHint =
    locale === "pa"
      ? "Write in Punjabi (Gurmukhi script), max 3 short lines."
      : locale === "en"
        ? "Write in simple English (India), max 3 short lines."
        : "Write in Hindi (Devanagari), max 3 short lines.";
  return {
    method: "POST",
    url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    contentType: "application/json",
    format: "json",
    body: {
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${langHint} Rewrite this daily WhatsApp update for an Indian family about home exercise. Keep every fact and number exactly. No medical advice. Keep the signature line unchanged.\n\n${template}`,
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.3, maxOutputTokens: 256 },
    },
  };
}

export function buildOpenAIPolishPayload(template: string, model = "gpt-4o-mini", base = "https://api.openai.com/v1"): WireRequest {
  return {
    method: "POST",
    url: `${base}/chat/completions`,
    headers: { Authorization: `Bearer ${REDACT}`, "Content-Type": "application/json" },
    contentType: "application/json",
    format: "json",
    body: {
      model,
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content:
            "You rewrite a daily WhatsApp update for an Indian family about their elder's home exercise session. Write warm, short Hinglish (Roman script), max 4 lines. Keep every fact, number and pain word exactly. Never add medical advice. Keep the last signature line unchanged.",
        },
        { role: "user", content: template },
      ],
    },
  };
}

export function telephonyWireVariants(elder: Elder): WireVariant[] {
  const web = "https://sahara.example";
  const stream = "wss://gateway.example/vobiz?callId=demo&sig=…";
  const vobiz = buildVobizCallPayload(elder, {
    answerUrl: `${web}/api/webhooks/vobiz/answer`,
    hangupUrl: `${web}/api/webhooks/vobiz`,
    ringUrl: `${web}/api/webhooks/vobiz`,
    from: "+91XXXXXXXXXX",
    streamWssForLog: stream,
  });
  return [
    { provider: "twilio", label: "Twilio Programmable Voice", request: buildTwilioCallPayload(elder) },
    { provider: "exotel", label: "Exotel (India)", request: buildExotelCallPayload(elder) },
    { provider: "vobiz", label: "Vobiz L0 stream", request: vobiz },
  ];
}

export function whatsappWireVariants(to: string, body: string): WireVariant[] {
  return [
    { provider: "twilio", label: "Twilio WhatsApp", request: buildTwilioWhatsAppPayload(to, body) },
    { provider: "meta", label: "Meta WhatsApp Cloud API", request: buildMetaWhatsAppPayload(to, body) },
  ];
}

export function mockSyntheticResponse(
  provider: string,
  opts: { to?: string; from?: string } = {},
): { status: number; body: Record<string, unknown> } {
  const sid = provider === "twilio" ? "CA" : provider === "exotel" ? "exotel-call-" : "wamid.";
  const id = `${sid}${Math.random().toString(36).slice(2, 12)}`;
  if (provider === "openai") {
    return { status: 200, body: { id: "chatcmpl-mock", object: "chat.completion", choices: [{ message: { role: "assistant", content: "(template used — LLM skipped in demo)" } }] } };
  }
  if (provider === "meta") {
    const waId = (opts.to ?? "").replace(/\D/g, "");
    return { status: 200, body: { messaging_product: "whatsapp", contacts: [{ input: waId, wa_id: waId }], messages: [{ id }] } };
  }
  if (provider === "exotel") {
    return { status: 200, body: { Call: { Sid: id, Status: "in-progress", Direction: "outbound-api" } } };
  }
  return {
    status: 201,
    body: { sid: id, status: provider === "twilio" ? "queued" : "sent", to: opts.to ?? null, from: opts.from ?? null, date_created: new Date().toISOString() },
  };
}