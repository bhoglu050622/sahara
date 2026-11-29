"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProviderEvent, ProviderEventKind } from "@/lib/types";

const KINDS: { id: ProviderEventKind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "telephony", label: "Telephony" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "llm", label: "LLM" },
];

function formatPayload(body: ProviderEvent["request"]["body"], format: ProviderEvent["request"]["format"]): string {
  if (format === "xml" && typeof body === "string") return body;
  if (typeof body === "string") return body;
  const asJson = JSON.stringify(body, null, 2);
  if (format === "form" && typeof body === "object") {
    const lines = Object.entries(body).map(([k, v]) => {
      const val = String(v);
      if (k === "Twiml" || val.startsWith("<")) return `${k}=\n${val}`;
      return `${k}=${val}`;
    });
    return lines.join("\n\n");
  }
  return asJson;
}

function variantTabId(event: ProviderEvent, idx: number) {
  return `${event.id}-${idx}`;
}

export function ProviderEventLogPanel({
  sessionId,
  compact,
  className,
}: {
  sessionId?: string | null;
  compact?: boolean;
  className?: string;
}) {
  const [events, setEvents] = useState<ProviderEvent[]>([]);
  const [filter, setFilter] = useState<ProviderEventKind | "all">("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [variantTab, setVariantTab] = useState<Record<string, number>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    const params = new URLSearchParams({ limit: "40" });
    if (filter !== "all") params.set("kind", filter);
    if (sessionId) params.set("sessionId", sessionId);
    setLoading(true);
    fetch(`/api/events?${params}`)
      .then((r) => r.json())
      .then((d) => setEvents(d.events ?? []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, [filter, sessionId]);

  useEffect(() => {
    const kick = window.setTimeout(() => void load(), 0);
    const t = window.setInterval(() => void load(), 4000);
    return () => {
      clearTimeout(kick);
      clearInterval(t);
    };
  }, [load]);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  return (
    <div className={cn("rounded-2xl border border-border bg-card shadow-sm", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <p className="text-sm font-semibold">Provider Event Log · एपीआई लॉग</p>
          {!compact && <p className="text-xs text-muted-foreground">Exact Twilio TwiML, Exotel ExoML, Meta WhatsApp JSON, OpenAI payloads</p>}
        </div>
        <div className="flex flex-wrap gap-1">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setFilter(k.id)}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-medium",
                filter === k.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80",
              )}
            >
              {k.label}
            </button>
          ))}
          <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={load}>
            Refresh
          </Button>
        </div>
      </div>

      {loading && events.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">Loading wire events…</p>
      ) : events.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">No events yet. Start a call or complete a session to populate the log.</p>
      ) : (
        <ul className={cn("divide-y divide-border", compact ? "max-h-64 overflow-y-auto" : "max-h-[480px] overflow-y-auto")}>
          {events.map((event) => {
            const open = expanded === event.id;
            const tab = variantTab[event.id] ?? 0;
            const req = tab === 0 ? event.request : event.variants?.[tab - 1]?.request ?? event.request;
            const bodyText = formatPayload(req.body, req.format);
            const copyId = `body-${event.id}-${tab}`;
            return (
              <li key={event.id} className="px-4 py-3">
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-3 text-left"
                  onClick={() => setExpanded(open ? null : event.id)}
                >
                  <span>
                    <span className="block text-sm font-medium">{event.label}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="rounded bg-muted px-1.5 py-0.5 font-mono uppercase">{event.kind}</span>
                      <span>{new Date(event.createdAt).toLocaleTimeString()}</span>
                      {event.durationMs != null && <span>{event.durationMs} ms</span>}
                      <span className={event.mode === "mock" ? "text-amber-700" : "text-emerald-700"}>{event.mode}</span>
                    </span>
                    {event.demoNotice && (
                      <span className="mt-1 block text-xs font-semibold text-amber-800">{event.demoNotice}</span>
                    )}
                  </span>
                  {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
                </button>

                {open && (
                  <div className="mt-3 space-y-3">
                    {(event.variants?.length ?? 0) > 0 && (
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => setVariantTab((s) => ({ ...s, [event.id]: 0 }))}
                          className={cn(
                            "rounded-lg px-2 py-1 text-xs font-medium",
                            tab === 0 ? "bg-sky-100 text-sky-900" : "bg-muted",
                          )}
                        >
                          Twilio
                        </button>
                        {event.variants!.map((v, i) => (
                          <button
                            key={variantTabId(event, i)}
                            type="button"
                            onClick={() => setVariantTab((s) => ({ ...s, [event.id]: i + 1 }))}
                            className={cn(
                              "rounded-lg px-2 py-1 text-xs font-medium",
                              tab === i + 1 ? "bg-sky-100 text-sky-900" : "bg-muted",
                            )}
                          >
                            {v.provider === "meta" ? "Meta Cloud API" : v.provider === "exotel" ? "Exotel" : v.provider}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="rounded-xl bg-muted/50 p-3 font-mono text-xs">
                      <p>
                        <span className="font-semibold text-foreground">{req.method}</span> {req.url}
                      </p>
                      <p className="mt-1 text-muted-foreground">Content-Type: {req.contentType}</p>
                      {Object.keys(req.headers).length > 0 && (
                        <pre className="mt-2 whitespace-pre-wrap break-all text-[0.65rem] text-muted-foreground">
                          {JSON.stringify(req.headers, null, 2)}
                        </pre>
                      )}
                    </div>

                    {event.referenceXml && tab !== 0 && (
                      <div className="rounded-xl border border-dashed border-border p-3">
                        <p className="mb-2 text-xs font-semibold">Reference ExoML (Exotel applet)</p>
                        <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-[0.65rem]">{event.referenceXml}</pre>
                      </div>
                    )}

                    {typeof req.body === "object" && "Twiml" in (req.body as object) && (
                      <div className="rounded-xl border border-border p-3">
                        <p className="mb-2 text-xs font-semibold">TwiML body</p>
                        <pre className="max-h-48 overflow-auto whitespace-pre-wrap text-[0.65rem]">{String((req.body as Record<string, string>).Twiml)}</pre>
                      </div>
                    )}

                    <div className="relative">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="absolute right-2 top-2 h-8 gap-1 text-xs"
                        onClick={() => void copyText(copyId, bodyText)}
                      >
                        {copied === copyId ? <Check className="size-3" /> : <Copy className="size-3" />}
                        Copy payload
                      </Button>
                      <pre className="max-h-56 overflow-auto rounded-xl bg-slate-950 p-3 pt-10 text-[0.65rem] leading-relaxed text-slate-100">
                        {bodyText}
                      </pre>
                    </div>

                    {event.response && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                        <p className="mb-1 text-xs font-semibold">Synthetic / provider response · {event.response.status}</p>
                        <pre className="max-h-32 overflow-auto text-[0.65rem]">{JSON.stringify(event.response.body, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Floating drawer toggled from the header or call result. */
export function ProviderEventLogDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal aria-label="Provider event log">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-background shadow-2xl ring-1 ring-border">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="font-semibold">Wire inspector</p>
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-muted" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <ProviderEventLogPanel className="border-0 shadow-none" />
      </div>
    </div>
  );
}
