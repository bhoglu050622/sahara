import type { WhatsAppMessage } from "@/lib/types";

export const WHATSAPP_FOOTER = "Sahara · exercise coach, doctor nahi";

export const TEMPLATE_NAMES = {
  dailySummary: "sahara_daily_summary",
  safetyAlert: "sahara_safety_alert",
  missedCall: "sahara_missed_call",
} as const;

/** Meta's pre-approved sandbox template — opens the 24 h service window. */
export const HELLO_WORLD_TEMPLATE = "hello_world";

export type SummaryLocale = "hi" | "en" | "pa";

export const QUICK_REPLY_ACK_TEXTS = [
  "main abhi call kar raha hoon",
  "main call kar raha hoon",
  "calling now",
] as const;

export function normalizeQuickReplyText(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

export function isAlertAckQuickReply(text: string): boolean {
  const n = normalizeQuickReplyText(text);
  return QUICK_REPLY_ACK_TEXTS.some((q) => n.includes(q) || n === q);
}

export function templateLanguageForLocale(locale?: string): SummaryLocale {
  const l = (locale ?? "hi").toLowerCase();
  if (l.startsWith("en")) return "en";
  if (l.startsWith("pa")) return "pa";
  return "hi";
}

export type MetaSendBody = Record<string, unknown>;

function recipientDigits(e164: string): string {
  return e164.replace(/\D/g, "");
}

export function buildHelloWorldTemplate(toE164Phone: string): MetaSendBody {
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipientDigits(toE164Phone),
    type: "template",
    template: {
      name: HELLO_WORLD_TEMPLATE,
      language: { code: "en_US" },
    },
  };
}

export function buildFreeformText(toE164Phone: string, body: string): MetaSendBody {
  const text = body.includes(WHATSAPP_FOOTER) ? body : `${body}\n\n— ${WHATSAPP_FOOTER}`;
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipientDigits(toE164Phone),
    type: "text",
    text: { preview_url: false, body: text },
  };
}

/** Submitted for Meta review — used when META_WHATSAPP_TEMPLATES_APPROVED=1. */
export function buildSafetyAlertTemplate(
  toE164Phone: string,
  locale: SummaryLocale,
  params: { salutation: string; quote: string; detailUrl?: string },
): MetaSendBody {
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipientDigits(toE164Phone),
    type: "template",
    template: {
      name: TEMPLATE_NAMES.safetyAlert,
      language: { code: locale === "en" ? "en" : locale === "pa" ? "pa" : "hi" },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: params.salutation },
            { type: "text", text: params.quote.slice(0, 200) },
          ],
        },
        {
          type: "button",
          sub_type: "quick_reply",
          index: 0,
          parameters: [{ type: "payload", payload: "ack_call_now" }],
        },
      ],
    },
  };
}

export function metaPayloadForMessage(
  toE164Phone: string,
  kind: WhatsAppMessage["kind"],
  body: string,
  opts: { templatesApproved?: boolean; locale?: string; salutation?: string; quote?: string } = {},
): MetaSendBody[] {
  if (kind === "alert" && opts.templatesApproved && opts.salutation && opts.quote) {
    return [
      buildSafetyAlertTemplate(toE164Phone, templateLanguageForLocale(opts.locale), {
        salutation: opts.salutation,
        quote: opts.quote,
      }),
    ];
  }
  // Business-initiated: hello_world opens the window, then service text inside 24 h.
  return [buildHelloWorldTemplate(toE164Phone), buildFreeformText(toE164Phone, body)];
}