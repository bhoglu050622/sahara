import { randomUUID } from "node:crypto";
import type { Elder, ProviderEvent, ProviderEventKind } from "@/lib/types";
import type { WireRequest, WireVariant } from "./provider-payloads";
import {
  buildOpenAIPolishPayload,
  exotelExomlReference,
  mockSyntheticResponse,
  telephonyWireVariants,
  whatsappWireVariants,
} from "./provider-payloads";
import { llmProvider, telephonyProvider, whatsappProvider } from "./providers";
import { updateStore } from "./store";

export function logProviderEvent(input: {
  kind: ProviderEventKind;
  label: string;
  provider: string;
  mode: "mock" | "live";
  sessionId?: string | null;
  request: WireRequest;
  variants?: WireVariant[];
  referenceXml?: string;
  response?: { status: number; body: unknown };
  durationMs?: number;
  error?: string;
}): ProviderEvent {
  const event: ProviderEvent = {
    id: randomUUID(),
    kind: input.kind,
    label: input.label,
    provider: input.provider,
    mode: input.mode,
    sessionId: input.sessionId ?? null,
    createdAt: new Date().toISOString(),
    durationMs: input.durationMs,
    demoNotice: input.mode === "mock" ? "Demo mode: this is exactly what would be sent" : undefined,
    request: input.request,
    variants: input.variants,
    referenceXml: input.referenceXml,
    response: input.response,
    error: input.error,
  };
  updateStore((data) => {
    if (!data.events) data.events = [];
    data.events.unshift(event);
    if (data.events.length > 200) data.events.length = 200;
  });
  return event;
}

export function logMockTelephonyCall(elder: Elder, sessionId?: string | null) {
  const variants = telephonyWireVariants(elder);
  const primary = variants[0]!;
  const form = (typeof primary.request.body === "object" ? primary.request.body : {}) as Record<string, unknown>;
  return logProviderEvent({
    kind: "telephony",
    label: `Outbound morning call to ${elder.salutation}`,
    provider: telephonyProvider(),
    mode: "mock",
    sessionId,
    request: primary.request,
    variants,
    referenceXml: exotelExomlReference(elder),
    response: mockSyntheticResponse("twilio", { to: form.To as string | undefined, from: form.From as string | undefined }),
    durationMs: 42,
  });
}

export function logMockWhatsApp(to: string, body: string, kind: "summary" | "alert", sessionId?: string | null) {
  const variants = whatsappWireVariants(to, body);
  const meta = variants.find((v) => v.provider === "meta") ?? variants[1]!;
  return logProviderEvent({
    kind: "whatsapp",
    label: kind === "alert" ? "URGENT WhatsApp alert to family" : "Daily WhatsApp summary to family",
    provider: whatsappProvider(),
    mode: "mock",
    sessionId,
    request: meta.request,
    variants,
    response: mockSyntheticResponse("meta", { to }),
    durationMs: 38,
  });
}

export function logMockLlmPolish(template: string, sessionId?: string | null) {
  return logProviderEvent({
    kind: "llm",
    label: "Optional summary wording polish (skipped — using template)",
    provider: llmProvider(),
    mode: "mock",
    sessionId,
    request: buildOpenAIPolishPayload(template),
    response: mockSyntheticResponse("openai"),
    durationMs: 0,
  });
}