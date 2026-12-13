import type { ProviderEvent, WireRequest } from "@/lib/types";

export interface EventTab {
  key: string;
  label: string;
  provider: string;
  request: WireRequest;
  primary: boolean;
}

const PROVIDER_LABELS: Record<string, string> = {
  twilio: "Twilio",
  exotel: "Exotel",
  vobiz: "Vobiz",
  meta: "Meta Cloud API",
  openai: "OpenAI",
};

export function providerLabel(provider: string): string {
  return PROVIDER_LABELS[provider.toLowerCase()] ?? provider;
}

/** Indents compact XML (TwiML / ExoML) for display; leaves the wire string untouched elsewhere. */
export function prettyXml(xml: string): string {
  const parts = xml.replace(/>\s*</g, ">\n<").split("\n");
  let depth = 0;
  return parts
    .map((line) => {
      const closing = /^<\//.test(line);
      const selfContained = /^<[^/!?][^>]*\/>$/.test(line) || /^<([\w:]+)[^>]*>.*<\/\1>$/.test(line);
      if (closing) depth = Math.max(0, depth - 1);
      const out = `${"  ".repeat(depth)}${line}`;
      if (!closing && !selfContained && /^<[^/!?]/.test(line)) depth++;
      return out;
    })
    .join("\n");
}

const sameRequest = (a: WireRequest, b: WireRequest) => a.method === b.method && a.url === b.url;

/**
 * One tab per provider. The request that was (or would be) actually sent is
 * marked primary and listed first, so it is never duplicated or mislabeled.
 */
export function eventTabs(event: ProviderEvent): EventTab[] {
  const variants = event.variants ?? [];
  if (variants.length === 0) {
    return [{ key: `${event.id}-0`, label: providerLabel(event.provider), provider: event.provider, request: event.request, primary: true }];
  }
  const tabs: EventTab[] = variants.map((v, i) => ({
    key: `${event.id}-${i}`,
    label: providerLabel(v.provider),
    provider: v.provider,
    request: v.request,
    primary: sameRequest(v.request, event.request),
  }));
  if (!tabs.some((t) => t.primary)) {
    tabs.unshift({ key: `${event.id}-p`, label: providerLabel(event.provider), provider: event.provider, request: event.request, primary: true });
  }
  return [...tabs.filter((t) => t.primary), ...tabs.filter((t) => !t.primary)];
}
