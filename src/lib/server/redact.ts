import type { ProviderEvent, ProviderStatus } from "@/lib/types";

const PHONE_RE = /\+?\d[\d\s\-()]{8,}\d/g;

function redactPhonesInString(s: string): string {
  return s.replace(PHONE_RE, "[redacted-phone]");
}

function redactValue(value: unknown, redactBodies: boolean): unknown {
  if (typeof value === "string") {
    let out = redactPhonesInString(value);
    if (redactBodies && out.length > 40) out = `${out.slice(0, 24)}…[redacted]`;
    return out;
  }
  if (Array.isArray(value)) return value.map((v) => redactValue(v, redactBodies));
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(o)) {
      const key = k.toLowerCase();
      if (key === "to" || key === "from" || key === "caller" || key === "phone" || key.endsWith("phone")) {
        next[k] = "[redacted-phone]";
      } else if (redactBodies && (key === "body" || key === "message" || key === "text" || key === "twiml")) {
        next[k] = typeof v === "string" ? "[redacted-body]" : redactValue(v, true);
      } else {
        next[k] = redactValue(v, redactBodies);
      }
    }
    return next;
  }
  return value;
}

export function redactProviderEvent(event: ProviderEvent): ProviderEvent {
  return {
    ...event,
    request: {
      ...event.request,
      body: redactValue(event.request.body, true) as ProviderEvent["request"]["body"],
    },
    variants: event.variants?.map((v) => ({
      ...v,
      request: { ...v.request, body: redactValue(v.request.body, true) as typeof v.request.body },
    })),
    referenceXml: event.referenceXml ? redactPhonesInString(event.referenceXml) : undefined,
    response: event.response
      ? { ...event.response, body: redactValue(event.response.body, true) }
      : undefined,
  };
}

export function redactProviderStatuses(statuses: ProviderStatus[]): ProviderStatus[] {
  return statuses.map((s) => ({ ...s, envVars: s.envVars.map(() => "[redacted]") }));
}